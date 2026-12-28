import * as utils from '@iobroker/adapter-core';
import { deviceRoot, isTuneIn } from './discovery';

class RadioManager extends utils.Adapter {
    private roots = new Set<string>();
    private timer?: ReturnType<typeof setInterval>;
    private busy = false;
    constructor(options: Partial<utils.AdapterOptions> = {}) {
        super({...options, name:'radiomanager'});
        this.on('ready', () => void this.ready().catch(e => this.log.error(String(e))));
        this.on('stateChange', (id, state) => {
            if (state && !state.ack) void this.command(id, state.val).catch(e => this.log.error(String(e)));
        });
        this.on('unload', callback => { if(this.timer) clearInterval(this.timer); callback(); });
    }
    private async field(id:string, type:'string'|'boolean'|'number', role:string, write=false) {
        await this.setObjectNotExistsAsync(id,{type:'state',common:{name:id.split('.').pop()!,type,role,read:true,write},native:{}});
    }
    private async ready() {
        await this.field('info.connection','boolean','indicator.connected');
        await this.field('catalog.query','string','text',true);
        await this.field('catalog.results','string','json');
        await this.field('catalog.error','string','text');
        await this.subscribeStatesAsync('*');
        await this.refresh();
        this.timer=setInterval(()=>void this.refresh().catch(e=>this.log.warn(String(e))),15000);
    }
    private async refresh() {
        if(this.busy) return;
        this.busy=true;
        try {
            const objects=await this.getForeignObjectsAsync('alexa2.*.Echo-Devices.*.Music-Provider.TuneIn','state');
            this.roots=new Set(Object.keys(objects).map(deviceRoot).filter((x):x is string=>!!x));
            let connected=false;
            for(const root of this.roots) {
                const base='devices.'+root.replace(/\./g,'_');
                const read=async(s:string)=>(await this.getForeignStateAsync(root+'.'+s))?.val;
                const name=String(await read('Info.name')??root);
                const group=await read('Info.isMultiroomDevice')===true;
                await this.setObjectNotExistsAsync(base,{type:'channel',common:{name},native:{root}});
                for(const key of ['name','station','title','provider','error']) await this.field(base+'.'+key,'string','text',key==='station');
                for(const key of ['group','playing','reachable','stop']) await this.field(base+'.'+key,'boolean',key==='stop'?'button':'indicator',key==='stop');
                const reachable=await read('Player.reachable')===true;
                const provider=String(await read('Player.providerName')??'');
                const values={name,group,reachable,provider,title:String(await read('Player.currentTitle')??''),playing:isTuneIn(provider)&&await read('Player.currentState')===true};
                for(const [key,val] of Object.entries(values)) await this.setStateChangedAsync(base+'.'+key,{val,ack:true});
                const instance=root.split('.').slice(0,2).join('.');
                connected ||= (await this.getForeignStateAsync(instance+'.info.connection'))?.val===true;
            }
            await this.setStateChangedAsync('info.connection',{val:connected,ack:true});
        } finally {this.busy=false;}
    }
    private async command(id:string,value:ioBroker.StateValue) {
        const local=id.slice(this.namespace.length+1);
        if(local==='catalog.query' && typeof value==='string') {
            await this.setStateAsync(local,{val:value,ack:true});
            try {
                const query=value.trim();
                if(!query || query.length>120) throw new Error('Enter 1–120 characters');
                const url=new URL('https://de1.api.radio-browser.info/json/stations/search');
                url.searchParams.set('name',query);
                url.searchParams.set('limit','50');
                url.searchParams.set('hidebroken','true');
                const country=String(this.config.country??'DE');
                if(/^[A-Z]{2}$/.test(country)) url.searchParams.set('countrycode',country);
                const response=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{'User-Agent':'ioBroker.radiomanager/0.1.0'}});
                if(!response.ok) throw new Error('Catalog HTTP '+response.status);
                const rows=await response.json() as Array<{stationuuid:string;name:string;countrycode:string;tags:string}>;
                await this.setStateAsync('catalog.results',{val:JSON.stringify(rows.map(r=>({id:r.stationuuid,name:r.name,country:r.countrycode,tags:r.tags,tuneInQuery:r.name}))),ack:true});
                await this.setStateAsync('catalog.error',{val:'',ack:true});
            } catch(e) {await this.setStateAsync('catalog.error',{val:String(e),ack:true});}
            return;
        }
        for(const root of this.roots) {
            const base='devices.'+root.replace(/\./g,'_');
            if(local!==base+'.station' && local!==base+'.stop') continue;
            try {
                const group=(await this.getForeignStateAsync(root+'.Info.isMultiroomDevice'))?.val===true;
                if(group && !this.config.experimentalMultiroom) throw new Error('Multiroom control is experimental and disabled');
                if(local.endsWith('.station')) {
                    if(typeof value!=='string'||!value.trim()||value.length>200) throw new Error('Invalid station name');
                    await this.setForeignStateAsync(root+'.Music-Provider.TuneIn',{val:value.trim(),ack:false});
                } else if(value===true) {
                    await this.setForeignStateAsync(root+'.Player.controlStop',{val:true,ack:false});
                }
                await this.setStateAsync(local,{val:local.endsWith('.stop')?false:value,ack:true});
                await this.setStateAsync(base+'.error',{val:'Command submitted; playback not yet verified',ack:true});
            } catch(e) {await this.setStateAsync(base+'.error',{val:String(e),ack:true});}
            return;
        }
    }
}
if(require.main!==module) module.exports=(options:Partial<utils.AdapterOptions>)=>new RadioManager(options);
else new RadioManager();
