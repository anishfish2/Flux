import path from 'path';
import { app } from 'electron';

// We need to use dynamic imports for @xenova/transformers because it is an ESM-only module
// and Electron main process runs in CommonJS.

let pipeline: any = null;
let env: any = null;

async function loadTransformers() {
    if (!pipeline || !env) {
        // Dynamic import is required for ESM-only modules in Electron main process
        // We use new Function to bypass TypeScript transpilation to require()
        const dynamicImport = new Function('modulePath', 'return import(modulePath)');
        const transformers = await dynamicImport('@xenova/transformers');
        pipeline = transformers.pipeline;
        env = transformers.env;

        // Set cache path to user data directory to ensure we can write to it
        // In production, resources path is read-only
        env.cacheDir = path.join(app.getPath('userData'), 'models');
        env.allowLocalModels = true;
        env.allowRemoteModels = true;
    }
    return { pipeline, env };
}

let extractor: any = null;

export async function initModel() {
    if (!extractor) {
        console.log('Loading semantic model...');
        try {
            const { pipeline } = await loadTransformers();
            extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
            console.log('Semantic model loaded');
        } catch (err) {
            console.error('Failed to load semantic model', err);
            throw err;
        }
    }
    return extractor;
}

export async function getEmbedding(text: string): Promise<number[]> {
    try {
        const model = await initModel();
        // Truncate text if too long to avoid token limit errors (model max is usually 512 tokens)
        const truncatedText = text.slice(0, 1000);
        const output = await model(truncatedText, { pooling: 'mean', normalize: true });
        if (!output || !output.data) {
            console.error('Model output is invalid:', output);
            return [];
        }
        return Array.from(output.data);
    } catch (err) {
        console.error('Error generating embedding', err);
        return [];
    }
}

let summarizer: any = null;

export async function initSummarizer() {
    if (!summarizer) {
        console.log('Loading summarization model...');
        try {
            const { pipeline } = await loadTransformers();
            // Use a small, fast model suitable for CPU inference
            summarizer = await pipeline('summarization', 'Xenova/distilbart-cnn-6-6');
            console.log('Summarization model loaded');
        } catch (err) {
            console.error('Failed to load summarization model', err);
            throw err;
        }
    }
    return summarizer;
}

export async function summarize(text: string): Promise<string> {
    try {
        const model = await initSummarizer();
        // Truncate text to avoid token limits
        const truncatedText = text.slice(0, 2000);

        const result = await model(truncatedText, {
            max_new_tokens: 30,
            min_new_tokens: 5,
            do_sample: false // Deterministic for speed
        });

        // @ts-ignore
        return result[0]?.summary_text || '';
    } catch (err) {
        console.error('Error generating summary', err);
        return `Error: ${err instanceof Error ? err.message : String(err)}`;
    }
}
