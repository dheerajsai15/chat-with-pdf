import { NextRequest, NextResponse } from "next/server";
import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';
import { OpenAIEmbeddings } from "@langchain/openai";
import pdf from "pdf-parse";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import type { Document } from "@langchain/core/documents";

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});

export async function POST(request: NextRequest){
    const formData = await request.formData();
    const file = formData.get('pdf') as File;
    console.log(file)
    const fileBuffer = await file.arrayBuffer();
    const pdfBuffer = Buffer.from(fileBuffer);
    let collectionName = file.name.toLowerCase().replace(/\.pdf$/, '');
    console.log("Collection name: "+ collectionName);
    
    const data = await pdf(pdfBuffer);
    const rawText = data.text;
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 200
    });
    const docs: Document[] = await textSplitter.createDocuments([rawText]);
    const docWithMetadata: Document[] = docs.map((doc,index) => ({
        ...doc,
        metadata: {
            ...doc.metadata,
            source: file.name
        },
        id: index.toString(),
    }))
    console.log(docWithMetadata[0]);

    const vectorStore = new Chroma(embeddings, {
        collectionName: collectionName
    });
    const response = await vectorStore.addDocuments(docWithMetadata);
    console.log(response)

    return NextResponse.json({ 
        message: `PDF processed and stored in Chroma collection: `,
        collectionName: collectionName
    });
}