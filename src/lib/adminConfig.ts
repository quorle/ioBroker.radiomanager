// Extend the global ioBroker adapter configuration type.
declare global {
    namespace ioBroker {
        interface AdapterConfig {
            country: string;
            experimentalMultiroom: boolean;
        }
    }
}
export {};
