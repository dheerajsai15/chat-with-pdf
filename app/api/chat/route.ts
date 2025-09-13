import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { Chroma } from "@langchain/community/vectorstores/chroma";
import { PromptTemplate } from "@langchain/core/prompts";
import { HumanMessage } from "@langchain/core/messages";
import { NextRequest, NextResponse } from "next/server";

const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
});

const chatModel = new ChatOpenAI({
  openAIApiKey: process.env.OPENAI_API_KEY!,
  modelName: 'gpt-3.5-turbo',
  temperature: 0.3
});

export async function POST(req: NextRequest){
    const body = await req.json();
    const collectionName = body.collectionName;
    const vectorStore = new Chroma(embeddings,{
        collectionName: collectionName
    });

    const query = body.query;
    const embedding = await embeddings.embedQuery(query);

    const results = await vectorStore.similaritySearchVectorWithScore(embedding,4);
    const context = results
                    .map(([document]) => document.pageContent)
                    .join("\n\n");
  
  const promptTemplate = PromptTemplate.fromTemplate(
    `You are an AI assistant tasked with answering questions based on the provided context.
    If the answer is not in the context, politely state that you cannot find the answer.

    Context:
    {context}

    Question: {query}
    Answer:`,
  );

 
  const formattedPrompt = await promptTemplate.format({
    context: context,
    query: query,
  });

  const response = await chatModel.invoke([
    new HumanMessage(formattedPrompt),
  ]);

  const answer = response.content;

  console.log("Query:", query);
  console.log("Retrieved Context:", context);
  console.log("LLM Answer:", answer);
  return NextResponse.json({query: query, answer: answer})
}