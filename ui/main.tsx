import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ThemeProvider,createTheme,CssBaseline,Box,Stack,Paper,Typography,Button,TextField,MenuItem,Slider,Switch,FormControlLabel,Tabs,Tab,Chip,Alert,IconButton,Tooltip} from '@mui/material';
import RadioIcon from '@mui/icons-material/Radio';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Stop from '@mui/icons-material/Stop';
import Star from '@mui/icons-material/Star';
import StarBorder from '@mui/icons-material/StarBorder';
type Locale = 'de' | 'en';
type ThemeMode = 'auto' | 'light' | 'dark';
type RadioValue = string | number | boolean | null;
interface IoState { val: RadioValue; ack?: boolean }
interface StationResult { id: string; tuneInQuery: string }
interface Alarm { time: string; days: number[]; station: string; enabled: boolean }
interface AdminSocket {
 emit(event: string, ...args: unknown[]): void;
 on(event: string, listener: () => void): void;
 off(event: string, listener: () => void): void;
 connected?: boolean;
 connect?: () => AdminSocket;
}
declare global { interface Window { io?: AdminSocket | (() => AdminSocket) } }
const source = window.io;
const candidate = typeof source === 'function' ? source() : source?.connect ? source.connect() : source;
if (!candidate || typeof candidate.emit !== 'function' || typeof candidate.on !== 'function' || typeof candidate.off !== 'function')
 throw new Error('Unsupported admin socket interface');
const socket: AdminSocket = candidate;
const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);
const tr={de:{device:'Gerät',search:'Sender suchen',play:'Abspielen',stop:'Stoppen',favorites:'Favoriten',recent:'Verlauf',volume:'Lautstärke',sleep:'Sleep-Timer (Minuten)',alarms:'Weckzeiten (JSON)',save:'Speichern',enabled:'Aktiv',name:'Anzeigename',theme:'Design',error:'Fehler'},en:{device:'Device',search:'Search stations',play:'Play',stop:'Stop',favorites:'Favorites',recent:'Recent requests',volume:'Volume',sleep:'Sleep timer (minutes)',alarms:'Alarms (JSON)',save:'Save',enabled:'Enabled',name:'Display name',theme:'Theme',error:'Error'}};
const parse = <T,>(value: string, fallback: T): T => {
 try { const parsed: unknown = JSON.parse(value); return Array.isArray(fallback) && !Array.isArray(parsed) ? fallback : parsed as T; }
 catch { return fallback; }
};
const rpc = <T,>(event: string, ...args: unknown[]): Promise<T> =>
 new Promise<T>((resolve, reject) => socket.emit(event, ...args, (err: unknown, data: T) => err ? reject(new Error(errorMessage(err))) : resolve(data)));
function App(){
 const [lang,L]=useState<Locale>(navigator.language.startsWith('de')?'de':'en'),t=tr[lang];
 const [page,setPage]=useState(0),[dark,setDark]=useState(()=>new URLSearchParams(location.search).get('theme')?.includes('dark') || matchMedia('(prefers-color-scheme: dark)').matches),[theme,T]=useState<ThemeMode>('auto'),[instances,I]=useState<string[]>([]),[instance,N]=useState(''),[states,S]=useState<Record<string, IoState | null>>({}),[device,D]=useState(''),[query,Q]=useState(''),[station,P]=useState(''),[error,E]=useState('');
 const prefix=instance+'.',base=prefix+'devices.'+device+'.';
 const val = <T extends string | number | boolean = string>(id: string, fallback?: T): T =>
  (states[id]?.val ?? fallback ?? '') as T;
 const write = (id: string, value: string | number | boolean): void => {
  void rpc<void>('setState',id,{val:value,ack:false}).catch((e: unknown)=>E(errorMessage(e)));
 };
 useEffect(()=>{const media=matchMedia('(prefers-color-scheme: dark)');const sync=()=>setDark(new URLSearchParams(location.search).get('theme')?.includes('dark') || media.matches);media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[]);
 useEffect(()=>{const load=()=>rpc<{rows: Array<{id: string}>}>('getObjectView','system','instance',{startkey:'system.adapter.radiomanager.',endkey:'system.adapter.radiomanager.\u9999'}).then(r=>{const a=r.rows.map(x=>x.id.replace('system.adapter.',''));I(a);N(old=>a.includes(old)?old:a[0]||'')}).catch((e: unknown)=>E(errorMessage(e)));socket.on('connect',load);if(socket.connected)void load();return()=>socket.off('connect',load)},[]);
 useEffect(()=>{if(!instance)return;let active=true;const load=()=>rpc<Record<string, IoState | null>>('getStates',prefix+'*').then(r=>{if(active)S(r||{})}).catch(e=>E(e.message));void load();const timer=setInterval(()=>{void load();},1000);return()=>{active=false;clearInterval(timer)}},[instance]);
 const devices=Object.keys(states).filter(k=>k.startsWith(prefix+'devices.')&&k.endsWith('.name')).map(k=>k.slice((prefix+'devices.').length,-5));
 useEffect(()=>{if(!devices.includes(device))D(devices[0]||'')},[devices.join('|'),device]);
 const fav=parse<string[]>(val(prefix+'favorites','[]'),[]),recent=parse<string[]>(val(prefix+'recent','[]'),[]),results=parse<StationResult[]>(val(prefix+'catalog.results','[]'),[]);
 const play=(name: string): void=>{if(device)write(base+'station',name)};
 const de=lang==='de', txt=(a: string,b: string): string=>de?a:b;
 const mui=createTheme({palette:{mode:theme==='auto'?(dark?'dark':'light'):theme},shape:{borderRadius:8}});
 const updateAlarms=(rows: Alarm[]): void=>write(base+'alarms',JSON.stringify(rows));
 const alarms=parse<Alarm[]>(val(base+'alarms','[]'),[]);
 const favorite=(name: string): void=>write(prefix+'favorites',JSON.stringify(fav.includes(name)?fav.filter(x=>x!==name):[...fav,name]));
 const stationRow=(name: string,key: string | number)=> <Paper key={key} variant="outlined" sx={{p:1.5,display:'flex',alignItems:'center',gap:1}}><RadioIcon color="action"/><Typography sx={{flex:1,overflowWrap:'anywhere'}}>{name}</Typography><Tooltip title={txt('Favorit umschalten','Toggle favorite')}><IconButton onClick={()=>favorite(name)}>{fav.includes(name)?<Star color="warning"/>:<StarBorder/>}</IconButton></Tooltip><Button startIcon={<PlayArrow/>} disabled={!device} onClick={()=>play(name)}>{t.play}</Button></Paper>;
 return <ThemeProvider theme={mui}><CssBaseline/><Box sx={{maxWidth:1200,mx:'auto',p:{xs:1.5,md:3}}}>
 <Stack direction="row" alignItems="center" spacing={2} sx={{mb:2,flexWrap:'wrap'}}><RadioIcon color="primary" fontSize="large"/><Box sx={{flex:1}}><Typography variant="h5">RadioManager</Typography><Typography variant="body2" color="text.secondary">{txt('Internetradio auf Alexa-Geräten und Gruppen','Internet radio on Alexa devices and groups')}</Typography></Box><TextField select size="small" label={t.theme} value={theme} onChange={e=>T(e.target.value as ThemeMode)}>{['auto','light','dark'].map(x=><MenuItem key={x} value={x}>{x}</MenuItem>)}</TextField><TextField select size="small" label="Language" value={lang} onChange={e=>L(e.target.value as Locale)}><MenuItem value="de">Deutsch</MenuItem><MenuItem value="en">English</MenuItem></TextField></Stack>
 {error&&<Alert severity="error">{error}</Alert>}
 <Paper variant="outlined" sx={{p:2,mb:2}}><Stack direction={{xs:'column',sm:'row'}} spacing={2}><TextField select label={txt('Instanz','Instance')} value={instance} onChange={e=>N(e.target.value)} sx={{minWidth:150}}>{instances.map(i=><MenuItem key={i} value={i}>{i}</MenuItem>)}</TextField><TextField select fullWidth label={t.device} value={device} onChange={e=>D(e.target.value)} helperText={txt('Wähle das Gerät, auf dem Radio abgespielt werden soll.','Choose the playback device.')}>{devices.map(d=><MenuItem key={d} value={d}>{val(prefix+'devices.'+d+'.displayName',val(prefix+'devices.'+d+'.name',d))}{val(prefix+'devices.'+d+'.group',false)?' · Multiroom':''}</MenuItem>)}</TextField></Stack></Paper>
 <Tabs value={page} onChange={(_,v)=>setPage(v)} variant="scrollable" scrollButtons="auto" sx={{mb:2,borderBottom:1,borderColor:'divider'}}>{[txt('Übersicht','Overview'),txt('Sendersuche','Search'),t.favorites,t.recent,txt('Timer & Wecker','Timers & alarms'),txt('Geräte','Devices')].map(x=><Tab key={x} label={x}/>)}</Tabs>
 {!device&&<Alert severity="info">{txt('Noch kein Wiedergabegerät verfügbar. Prüfe die Alexa2-Instanz.','No playback device available. Check Alexa2.')}</Alert>}
 {page===0&&<Paper variant="outlined" sx={{p:3}}><Stack direction={{xs:'column',sm:'row'}} spacing={3} alignItems="center"><Box sx={{width:144,height:144,bgcolor:'action.hover',borderRadius:2,display:'grid',placeItems:'center',overflow:'hidden'}}>{/^https?:\/\//i.test(val(base+'artwork'))?<Box component="img" src={String(val(base+'artwork'))} alt="Radio" sx={{width:'100%',height:'100%',objectFit:'contain'}}/>:<RadioIcon sx={{fontSize:64}} color="action"/>}</Box><Box sx={{flex:1,width:'100%'}}><Chip size="small" color={val(base+'playing',false)?'success':'default'} label={val(base+'playing',false)?txt('Wiedergabe aktiv','Playing'):txt('Gestoppt','Stopped')}/><Typography variant="h5" sx={{mt:1}}>{val(base+'title')||txt('Kein Titel verfügbar','No title available')}</Typography><Typography color="text.secondary">{val(base+'artist')} {val(base+'album')}</Typography><Typography variant="caption">{val(base+'provider')}</Typography><Stack direction="row" spacing={1} sx={{mt:2}}><TextField size="small" fullWidth label={txt('Sendername','Station name')} value={station} onChange={e=>P(e.target.value)}/><Button variant="contained" disabled={!device||!station.trim()} onClick={()=>play(station)}><PlayArrow/></Button><Button variant="outlined" disabled={!device} onClick={()=>write(base+'stop',true)}><Stop/></Button></Stack><Typography sx={{mt:2}}>{t.volume}: {val(base+'volume',0)}%</Typography><Slider disabled={!device} key={device+val(base+'volume')} defaultValue={val(base+'volume',0)} onChangeCommitted={(_,v)=>write(base+'volume',typeof v==='number'?v:(v[0]??0))}/></Box></Stack><Typography variant="body2" color="text.secondary">{val(base+'error')}</Typography></Paper>}
 {page===1&&<Stack spacing={2}><Typography color="text.secondary">{txt('Suche nach Radiosendern. Die Wiedergabe erfolgt über TuneIn; nicht jeder gefundene Sender ist dort verfügbar.','Search radio stations. Playback uses TuneIn; not every result is available there.')}</Typography><Stack component="form" direction="row" spacing={1} onSubmit={e=>{e.preventDefault();write(prefix+'catalog.query',query)}}><TextField fullWidth size="small" label={t.search} value={query} onChange={e=>Q(e.target.value)}/><Button type="submit" variant="contained" disabled={!instance||!query.trim()}>{t.search}</Button></Stack>{val(prefix+'catalog.error')&&<Alert severity="warning">{val(prefix+'catalog.error')}</Alert>}{results.map(r=>stationRow(r.tuneInQuery,r.id))}</Stack>}
 {page===2&&<Stack spacing={1}>{fav.length?fav.map(s=>stationRow(s,s)):<Typography color="text.secondary">{txt('Markiere Sender mit dem Stern, um sie hier zu speichern.','Star stations to save them here.')}</Typography>}</Stack>}
 {page===3&&<Stack spacing={1}><Typography color="text.secondary">{txt('Zuletzt angeforderte Sender.','Recently requested stations.')}</Typography>{recent.map(s=>stationRow(s,s))}</Stack>}
 {page===4&&device&&<Stack spacing={2}><Paper variant="outlined" sx={{p:2}}><Typography variant="h6">Sleep-Timer</Typography><Typography color="text.secondary" variant="body2">{txt('Stoppt die Radiowiedergabe nach der gewählten Zeit.','Stops radio playback after the selected time.')}</Typography><Stack direction="row" flexWrap="wrap" gap={1} sx={{mt:2}}>{[0,15,30,60,90,120].map(n=><Button key={n} variant={val(base+'sleepMinutes',0)===n?'contained':'outlined'} onClick={()=>write(base+'sleepMinutes',n)}>{n?n+' min':txt('Aus','Off')}</Button>)}</Stack></Paper><Paper variant="outlined" sx={{p:2}}><Typography variant="h6">{txt('Radiowecker','Radio alarms')}</Typography><Typography variant="body2" color="text.secondary">{txt('Startet einen Sender zur gewählten Uhrzeit an ausgewählten Tagen.','Starts a station at the selected time and days.')}</Typography>{alarms.map((a,i)=><Paper key={i} variant="outlined" sx={{p:2,my:1}}><Stack direction={{xs:'column',sm:'row'}} spacing={1}><TextField type="time" size="small" value={a.time} onChange={e=>updateAlarms(alarms.map((x,j)=>j===i?{...x,time:e.target.value}:x))}/><TextField size="small" label={txt('Sender','Station')} defaultValue={a.station} onBlur={e=>updateAlarms(alarms.map((x,j)=>j===i?{...x,station:e.target.value}:x))}/><FormControlLabel label={t.enabled} control={<Switch checked={a.enabled} onChange={e=>updateAlarms(alarms.map((x,j)=>j===i?{...x,enabled:e.target.checked}:x))}/>}/><Button color="error" onClick={()=>updateAlarms(alarms.filter((_,j)=>j!==i))}>{txt('Löschen','Delete')}</Button></Stack><Stack direction="row" flexWrap="wrap" gap={1} sx={{mt:1}}>{(de?['So','Mo','Di','Mi','Do','Fr','Sa']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map((d,k)=><Chip key={k} label={d} color={a.days.includes(k)?'primary':'default'} onClick={()=>updateAlarms(alarms.map((x,j)=>j===i?{...x,days:x.days.includes(k)?x.days.filter(v=>v!==k):[...x.days,k]}:x))}/>)}</Stack></Paper>)}<Button onClick={()=>updateAlarms([...alarms,{time:'07:00',days:[1,2,3,4,5],station:station||'Radio',enabled:false}])}>{txt('Wecker hinzufügen','Add alarm')}</Button></Paper></Stack>}
 {page===5&&device&&<Paper variant="outlined" sx={{p:2}}><Typography variant="h6">{t.device}</Typography><Typography variant="body2" color="text.secondary">{txt('Lege einen eigenen Anzeigenamen fest oder deaktiviere die Steuerung dieses Geräts.','Set a custom display name or disable control of this device.')}</Typography><FormControlLabel label={t.enabled} control={<Switch checked={val(base+'enabled',true)} onChange={e=>write(base+'enabled',e.target.checked)}/>}/><TextField fullWidth key={device} label={t.name} defaultValue={val(base+'displayName')} onBlur={e=>write(base+'displayName',e.target.value)}/></Paper>}
 </Box></ThemeProvider>
}
const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('RadioManager root element missing');
createRoot(rootElement).render(<App/>);
