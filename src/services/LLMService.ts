class LLMService {
    private static instance: LLMService;

    private constructor() { }

    public static getInstance(): LLMService {
        if (!LLMService.instance) {
            LLMService.instance = new LLMService();
        }
        return LLMService.instance;
    }

    public async initialize() {
        // No initialization needed for IPC
        console.log('LLMService initialized (using main process)');
    }

    public async summarize(text: string): Promise<string> {
        try {
            if (window.electron) {
                return await window.electron.summarize(text);
            }
            console.error('Electron API not available');
            return 'Summarization unavailable (Electron API missing)';
        } catch (error) {
            console.error('Summarization error:', error);
            return `Error: ${error instanceof Error ? error.message : String(error)}`;
        }
    }
}

export default LLMService.getInstance();
