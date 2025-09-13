'use client'; 

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import axios from "axios";

import { Button } from "@/components/ui/button";
import { toast, Toaster } from "sonner";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from '@/components/ui/scroll-area';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'ai';
  timestamp: Date;
}

const DynamicPdfViewer = dynamic(() => import('../components/ui/pdf-viewer').then(mod => mod.PdfViewer), {
  ssr: false, // THIS IS THE KEY!
  loading: () => (
    <Card className="h-[calc(100vh-250px)] flex items-center justify-center text-gray-500">
      Loading PDF viewer...
    </Card>
  ),
});

export default function Home() {
  const [pdfFile, setPdfFile] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'initial-ai',
      content: 'Hello! Upload a PDF to start chatting about it.',
      role: 'ai',
      timestamp: new Date(),
    },
  ]);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [isProcessingPdf, setIsProcessingPdf] = useState<boolean>(false);
  const [activeCollectionName, setActiveCollectionName] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setPdfFile(reader.result);
        }
      };
      reader.readAsDataURL(file);
      setIsProcessingPdf(true);
      setMessages((prevMessages) => [
            ...prevMessages,
            {
              id: Date.now().toString() + '-upload-start',
              content: `Uploading and processing "${file.name}"...`,
              role: 'ai',
              timestamp: new Date(),
            },
      ]);


      const formData = new FormData();
      formData.append('pdf', file);

      const response = await axios.post("/api/upload-pdf",formData)
      const result = response.data;
      console.log('PDF upload and processing successful:', result);
      toast.success("PDF Processed!",{
        description: `Your PDF "${file.name}" is ready for chat.`
      });
      setMessages((prevMessages) => [
          ...prevMessages,
          {
            id: Date.now().toString() + '-upload-success',
            content: `PDF "${file.name}" processed and ready for chat! You can now ask questions!`,
            role: 'ai',
            timestamp: new Date(),
          },
      ]);
      setIsProcessingPdf(false);
      console.log(result.collectionName);
      setActiveCollectionName(result.collectionName);
    } 
    else {
      setPdfFile(null);
      setActiveCollectionName(null);
      setMessages((prevMessages) => [
        ...prevMessages,
        {
          id: Date.now().toString() + '-clear',
          content: 'PDF cleared.',
          role: 'ai',
          timestamp: new Date(),
        }
      ])
    }
  };

  const handleSendMessage = async () => {
    if (inputMessage.trim() === '') return;
    if(!activeCollectionName){
      toast.error("No PDF Loaded",{
        description: "Please upload a PDF document first to start chatting.",
        dismissible: true
      })
      return;
    }

    const newUserMessage: Message = {
      id: Date.now().toString(),
      content: inputMessage.trim(),
      role: 'user',
      timestamp: new Date(),
    };

    setMessages((prevMessages) => [...prevMessages, newUserMessage]);
    setInputMessage('');

    const response = await axios.post("/api/chat",{
      query: inputMessage.trim(),
      collectionName: activeCollectionName
    })
    const result = response.data;

    const aiResponse: Message = {
      id: Date.now().toString() + '-ai',
      content: result.answer,
      role: 'ai',
      timestamp: new Date(),
    };
    setMessages((prevMessages) => [...prevMessages, aiResponse]);
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-screen bg-slate-50">
      <Toaster richColors position="top-center" />
      {/* Left Sidebar */}
      <div className="w-[400px] border-r bg-white p-6 flex flex-col">
        <div className="space-y-4 flex-grow">
          {/* Upload Section */}
          <Card className="p-4">
            <h2 className="font-semibold mb-2">Upload PDF</h2>
            <Input
              type="file"
              accept=".pdf"
              className="cursor-pointer"
              onChange={onFileChange}
              disabled={isProcessingPdf}
            />
          </Card>

          {/* PDF Viewer */}
          <div className="flex-1 min-h-0">
            <DynamicPdfViewer pdfFile={pdfFile} />
          </div>
        </div>
      </div>

      {/* Chat Section */}
      <div className="flex-1 flex flex-col h-full">
        {/* Chat Header */}
        <div className="p-6 border-b bg-white flex-shrink-0">
          <h1 className="text-xl font-semibold">Chat with PDF</h1>
          <p className="text-sm text-gray-500">Ask questions about your document</p>
        </div>

        {/* Messages Area */}
        <ScrollArea className="flex-1 min-h-0 px-6 py-4">
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 items-start ${msg.role === 'user' ? 'justify-end' : ''}`}
              >
                {msg.role === 'ai' && (
                  <Avatar>
                    <AvatarFallback>AI</AvatarFallback>
                  </Avatar>
                )}
                <Card
                  className={`p-4 max-w-[80%] ${
                    msg.role === 'user' ? 'bg-primary text-primary-foreground' : ''
                  } gap-2`}
                >
                  <p>{msg.content}</p>
                  <span className="text-xs text-gray-500 block">
                    {msg.timestamp.toLocaleTimeString()}
                  </span>
                </Card>
                {msg.role === 'user' && (
                  <Avatar>
                    <AvatarFallback>You</AvatarFallback>
                  </Avatar>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="p-6 border-t bg-white flex-shrink-0">
          <div className="flex gap-2">
            <Input
              placeholder="Type your message..."
              className="flex-1"
              value={inputMessage} 
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <Button onClick={handleSendMessage}>Send</Button>
          </div>
        </div>
      </div>
    </div>
  );
}