
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChatMessage, SystemInput } from '../types';
import { GlassCard } from './GlassCard';
import {
    Send,
    Bot,
    User,
    Camera,
    Mic,
    Plus,
    Image as ImageIcon,
    MapPin,
    X,
    Loader2,
    Lock,
    RotateCcw,
    StopCircle,
    FileText
} from 'lucide-react';
import { cameraService } from '../services/cameraService';
import { GoogleGenAI } from "@google/genai";
import { CameraComponent } from './CameraComponent';
import ReactMarkdown from 'react-markdown';
import remarkBreaks from 'remark-breaks';

// Speech Recognition Type Shim
declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

// User provided API Key
const API_KEY = process.env.GOOGLE_API_KEY;

export const ChatInterface: React.FC<{ context?: SystemInput }> = ({ context }) => {
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: '1',
            role: 'ai',
            text: 'Hello! I am your AgriVision AI Doctor. I can help with crop diagnosis, treatment, and farming advice. How can I assist you today?',
            timestamp: new Date()
        }
    ]);

    // Input State
    const [showAttachMenu, setShowAttachMenu] = useState(false);
    const [attachment, setAttachment] = useState<{ data: string, type: 'image' | 'document', name?: string } | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const docInputRef = useRef<HTMLInputElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Voice State
    const [isRecording, setIsRecording] = useState(false);
    const recognitionRef = useRef<any>(null);

    // Camera State
    const [showCamera, setShowCamera] = useState(false);
    // Permission State handled mostly by CameraComponent now for camera, but mic needs it here
    const [micPermissionError, setMicPermissionError] = useState(false);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping, attachment]);

    // Clean up mic on unmount
    useEffect(() => {
        return () => {
            if (recognitionRef.current) recognitionRef.current.stop();
        };
    }, []);

    const handleSend = async () => {
        if (!input.trim() && !attachment) return;

        const userMessage: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            text: input,
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');

        // Reset textarea height
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
        }

        const currentAttachment = attachment;
        setAttachment(null);
        setIsTyping(true);

        try {
            const ai = new GoogleGenAI({ apiKey: API_KEY });

            let contentParts: any[] = [];

            if (userMessage.text) {
                contentParts.push({ text: userMessage.text });
            }

            if (currentAttachment) {
                // Extract base64 data (remove data:mime;base64, prefix)
                const base64Data = currentAttachment.data.split(',')[1];
                const mimeType = currentAttachment.data.split(';')[0].split(':')[1];

                contentParts.push({
                    inlineData: {
                        mimeType: mimeType,
                        data: base64Data
                    }
                });
            }

            // Call Gemini API with Doctor Persona
            const response = await ai.models.generateContent({
                model: 'gemini-3-flash-preview',
                contents: { parts: contentParts },
                config: {
                    systemInstruction: `You are an AI assistant inside a chat application.

CRITICAL UI INSTRUCTION:

1. NEVER display raw JSON in the chat.
2. NEVER show structured objects, keys, or formatting like:
   { }, "intent", "confidence_score", "structured_data", etc.
3. ALWAYS convert any internal structured data into natural conversational text.

RESPONSE STYLE:

• Respond exactly like ChatGPT:
  - Clean chat bubble style
  - Plain readable sentences
  - Friendly and helpful tone
  - No technical metadata

• If structured data exists internally, you MUST:
  - Extract the useful information
  - Convert it into human-friendly explanation
  - Present it as normal chat text

FORMATTING RULES:

✔ Use short paragraphs
✔ Use bullet points when listing actions
✔ Use simple headings if helpful
✔ Sound like a human agricultural expert

CONTEXT DATA (IF AVAILABLE):
${context ? `
- Soil: pH ${context.soil?.ph}, N: ${context.soil?.nitrogen}, SOC: ${context.soil?.organicCarbon}
- Terrain: Elevation ${context.fullSoilData?.elevation}m, Slope ${context.fullSoilData?.slopeEstimate}%
- Current Weather: ${context.weather?.current.temp}°C, ${context.weather?.current.condition}
` : "No specific field data available yet."}

❌ DO NOT:
- Output JSON
- Show field names
- Show confidence scores
- Show internal intent tags
- Show system metadata

EXAMPLE CONVERSION:

Instead of:
{
 "intent": "general_info",
 "crop_name": "Paddy",
 "actions": [...]
}

You must respond like:

"Paddy (rice) is a major staple crop grown in water-rich conditions. To grow it successfully:

• Use certified high-yield seeds
• Maintain shallow standing water
• Follow proper nursery transplanting practices
• Monitor pests using IPM methods"

FINAL RULE:
The user must NEVER see the internal structure. Only natural conversation should be visible.
`
                }
            });


            const aiResponseText = response.text || "I couldn't generate a response.";

            const aiMessage: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'ai',
                text: aiResponseText,
                timestamp: new Date()
            };

            setMessages(prev => [...prev, aiMessage]);

        } catch (error: any) {
            console.error("Gemini API Error:", error);

            // Log detailed error but show user-friendly message
            if (error.message) {
                console.error("API Error Detail:", error.message);
            }

            const errorMessage: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'ai',
                text: "I encountered an error while processing your request. Please try again.",
                timestamp: new Date()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsTyping(false);
        }
    };

    // --- ACTIONS ---

    const toggleAttachMenu = () => {
        setShowAttachMenu(!showAttachMenu);
    };

    const handleLocation = async () => {
        // 1. Check support
        if (!navigator.geolocation) {
            alert("Geolocation is not supported by your browser");
            return;
        }

        // 2. Check Permission Status (Web API)
        if (navigator.permissions && navigator.permissions.query) {
            try {
                // @ts-ignore
                const result = await navigator.permissions.query({ name: 'geolocation' });
                if (result.state === 'denied') {
                    alert("Location permission denied.");
                    setShowAttachMenu(false);
                    return;
                }
            } catch (e) {
                // Ignore error
            }
        }

        // 3. Request Position
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = pos.coords.latitude.toFixed(4);
                const lng = pos.coords.longitude.toFixed(4);
                setInput(prev => {
                    const prefix = prev ? prev + ' ' : '';
                    return `${prefix}📍 [Location: ${lat}, ${lng}]`;
                });
                setShowAttachMenu(false);
            },
            (err) => {
                console.error("Location Error:", err);
                if (err.code === 1) {
                    alert("Location permission denied.");
                }
                setShowAttachMenu(false);
            }
        );
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setAttachment({
                    data: reader.result as string,
                    type: 'image',
                    name: file.name
                });
                setShowAttachMenu(false);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setAttachment({
                    data: reader.result as string,
                    type: 'document',
                    name: file.name
                });
                setShowAttachMenu(false);
            };
            reader.readAsDataURL(file);
        }
    };

    // --- VOICE LOGIC ---

    const handleMicClick = async () => {
        setShowAttachMenu(false); // Close menu if open

        if (isRecording) {
            if (recognitionRef.current) recognitionRef.current.stop();
            setIsRecording(false);
            return;
        }

        try {
            const stream = await cameraService.startMicrophone();
            cameraService.stopCamera(stream); // Just permission check

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                const recognition = new SpeechRecognition();
                recognition.continuous = false;
                recognition.interimResults = true;
                recognition.lang = 'en-US';

                recognition.onstart = () => setIsRecording(true);
                recognition.onend = () => setIsRecording(false);

                recognition.onresult = (event: any) => {
                    const transcript = Array.from(event.results)
                        // @ts-ignore
                        .map(result => result[0].transcript)
                        .join('');
                    if (event.results[0].isFinal) {
                        setInput(prev => (prev ? prev + ' ' : '') + transcript);
                    }
                };

                recognitionRef.current = recognition;
                recognition.start();
            } else {
                alert("Voice recognition not supported in this browser.");
            }

        } catch (error: any) {
            if (error.message === 'PERMISSION_DENIED') {
                setMicPermissionError(true);
            } else {
                alert("Microphone unavailable.");
            }
        }
    };

    // --- CAMERA LOGIC ---

    const handleCameraClick = () => {
        setShowAttachMenu(false);
        setShowCamera(true);
    };

    const handleCameraCapture = (imageData: string) => {
        setAttachment({
            data: imageData,
            type: 'image',
            name: 'Captured Photo'
        });
        setShowCamera(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // --- LAYOUT ---
    return (
        <div className="relative flex flex-col h-full w-full">

            {/* Messages Area - Scrollable Container */}
            <div className="flex-1 overflow-y-auto scroll-y-native scrollbar-hide space-y-4 px-4 pt-4 pb-40">
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                        <div className={`
              w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm
              ${msg.role === 'ai'
                                ? 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white'
                                : 'bg-emerald-500 text-white'}
            `}>
                            {msg.role === 'ai' ? <Bot size={16} /> : <User size={16} />}
                        </div>
                        <div className={`
              max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm break-words
              ${msg.role === 'ai'
                                ? 'bg-white/80 dark:bg-white/10 text-slate-800 dark:text-slate-100 rounded-tl-none border border-white/20'
                                : 'bg-emerald-600 text-white rounded-tr-none'}
            `}>
                            <ReactMarkdown
                                remarkPlugins={[remarkBreaks]}
                                components={{
                                    ul: (props) => <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />,
                                    ol: (props) => <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />,
                                    li: (props) => <li className="pl-1" {...props} />,
                                    h1: (props) => <h1 className="text-lg font-bold mb-2 mt-4" {...props} />,
                                    h2: (props) => <h2 className="text-base font-bold mb-2 mt-3" {...props} />,
                                    h3: (props) => <h3 className="text-sm font-bold mb-1 mt-2" {...props} />,
                                    strong: (props) => <strong className="font-bold" {...props} />,
                                    em: (props) => <em className="italic" {...props} />,
                                    p: (props) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
                                    a: (props) => <a className="underline hover:opacity-80 transition-opacity" target="_blank" rel="noopener noreferrer" {...props} />,
                                    blockquote: (props) => <blockquote className="border-l-4 border-white/30 pl-3 italic my-2" {...props} />,
                                    code: (props) => <code className="bg-black/10 dark:bg-white/10 rounded px-1 py-0.5 font-mono text-xs" {...props} />,
                                    pre: (props) => <pre className="bg-black/10 dark:bg-white/10 rounded p-2 overflow-x-auto my-2 text-xs" {...props} />,
                                }}
                            >
                                {msg.text}
                            </ReactMarkdown>
                        </div>
                    </div>
                ))}
                {isTyping && (
                    <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center flex-shrink-0">
                            <Bot size={16} />
                        </div>
                        <div className="bg-white/40 dark:bg-white/5 rounded-2xl rounded-tl-none px-4 py-3 border border-white/20">
                            <div className="flex gap-1">
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} className="h-4" />
            </div>

            {/* Input Area - Positioned Above Nav Bar */}
            <div className="absolute bottom-[85px] left-0 right-0 z-[60] px-4 pb-4 pointer-events-none">
                <div className="pointer-events-auto">
                    {/* Invisible Backdrop to close menu */}
                    {showAttachMenu && (
                        <div className="fixed inset-0 z-40" onClick={() => setShowAttachMenu(false)} />
                    )}

                    {/* Attachment Options Menu */}
                    {showAttachMenu && (
                        <div className="absolute bottom-20 left-6 bg-white/90 dark:bg-slate-800/90 backdrop-blur-xl rounded-xl shadow-xl border border-slate-100 dark:border-white/10 p-2 flex flex-col gap-1 animate-in fade-in slide-in-from-bottom-2 z-50 min-w-[180px]">
                            <button
                                onClick={handleCameraClick}
                                className="flex items-center gap-3 px-3 py-3 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg text-sm text-slate-700 dark:text-slate-200 font-medium transition-colors text-left"
                            >
                                <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center flex-shrink-0">
                                    <Camera size={16} className="text-emerald-500" />
                                </div>
                                Take Image
                            </button>
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center gap-3 px-3 py-3 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg text-sm text-slate-700 dark:text-slate-200 font-medium transition-colors text-left"
                            >
                                <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                                    <ImageIcon size={16} className="text-blue-500" />
                                </div>
                                Upload Image
                            </button>
                            <button
                                onClick={() => docInputRef.current?.click()}
                                className="flex items-center gap-3 px-3 py-3 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg text-sm text-slate-700 dark:text-slate-200 font-medium transition-colors text-left"
                            >
                                <div className="w-8 h-8 rounded-full bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center flex-shrink-0">
                                    <FileText size={16} className="text-purple-500" />
                                </div>
                                Upload Document
                            </button>
                            <button
                                onClick={handleLocation}
                                className="flex items-center gap-3 px-3 py-3 hover:bg-slate-50 dark:hover:bg-white/5 rounded-lg text-sm text-slate-700 dark:text-slate-200 font-medium transition-colors text-left"
                            >
                                <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center flex-shrink-0">
                                    <MapPin size={16} className="text-rose-500" />
                                </div>
                                Share Location
                            </button>

                            <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleFileUpload} />
                            <input type="file" accept=".pdf,.doc,.docx,.txt" ref={docInputRef} className="hidden" onChange={handleDocUpload} />
                        </div>
                    )}

                    {/* The Bar */}
                    <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-emerald-100/50 dark:border-white/10 rounded-3xl p-1.5 shadow-xl flex items-end gap-2 relative z-50">

                        {/* Attachment Thumbnail Preview (Inside Bar) */}
                        {attachment && (
                            <div className="absolute bottom-full left-0 mb-2 ml-2 animate-in fade-in slide-in-from-bottom-2">
                                <div className="relative group">
                                    {attachment.type === 'image' ? (
                                        <img src={attachment.data} alt="Attachment" className="h-16 w-16 rounded-xl object-cover border-2 border-white dark:border-slate-700 shadow-md" />
                                    ) : (
                                        <div className="h-16 w-16 rounded-xl bg-white dark:bg-slate-800 border-2 border-white dark:border-slate-700 shadow-md flex flex-col items-center justify-center">
                                            <FileText size={24} className="text-purple-500 mb-1" />
                                            <span className="text-[8px] text-slate-500 font-medium truncate w-full px-1 text-center">{attachment.name?.slice(0, 8)}...</span>
                                        </div>
                                    )}
                                    <button
                                        onClick={() => setAttachment(null)}
                                        className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-sm hover:bg-rose-600 transition-colors"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Expand Button */}
                        <button
                            onClick={toggleAttachMenu}
                            className={`p-3 rounded-full transition-all flex-shrink-0 ${showAttachMenu ? 'bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white rotate-45' : 'bg-slate-50 dark:bg-white/5 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10'}`}
                        >
                            <Plus size={20} />
                        </button>

                        {/* Input Field */}
                        <textarea
                            ref={textareaRef}
                            value={input}
                            onChange={(e) => {
                                setInput(e.target.value);
                                if (showAttachMenu) setShowAttachMenu(false); // Close menu on typing
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder={isRecording ? "Listening..." : "Ask AgriVision..."}
                            rows={1}
                            className="flex-1 bg-transparent py-3 px-1 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none resize-none max-h-[120px] min-h-[44px] pointer-events-auto select-text"
                            style={{ height: 'auto', minHeight: '44px' }}
                            onInput={(e) => {
                                const target = e.target as HTMLTextAreaElement;
                                target.style.height = 'auto';
                                target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
                            }}
                        />

                        {/* Right Actions */}
                        <div className="flex items-center gap-1 pb-0.5">
                            {(!input && !attachment) ? (
                                <>
                                    <button
                                        onClick={handleMicClick}
                                        className={`p-2.5 rounded-full transition-all ${isRecording ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/30' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5'}`}
                                    >
                                        {isRecording ? <StopCircle size={20} /> : <Mic size={20} />}
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={handleSend}
                                    className="p-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg transition-all active:scale-95 flex items-center justify-center"
                                >
                                    <Send size={18} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Internal Camera Modal - Using Reusable Component */}
            {showCamera && (
                <CameraComponent
                    onCapture={handleCameraCapture}
                    onClose={() => setShowCamera(false)}
                    title="Take Photo"
                    instructionText="Align subject for analysis"
                />
            )}

            {/* Mic Permission Blocked Modal */}
            {micPermissionError && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 animate-in fade-in">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-2xl p-6 shadow-2xl space-y-4 text-center">
                        <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/20 rounded-full flex items-center justify-center mx-auto mb-2">
                            <Lock size={32} className="text-amber-500" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Microphone Blocked</h3>
                        <div className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed text-left bg-slate-50 dark:bg-white/5 p-4 rounded-xl space-y-2">
                            <p className="font-semibold text-center mb-2">To enable microphone:</p>
                            <div className="flex items-start gap-2">
                                <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">1</span>
                                <span>Click the 🔒 <strong>Lock icon</strong> in your browser address bar.</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">2</span>
                                <span>Set <strong>Microphone</strong> to <span className="text-emerald-600 font-bold">Allow</span>.</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <span className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">3</span>
                                <span>Refresh the page.</span>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button
                                onClick={() => setMicPermissionError(false)}
                                className="flex-1 py-3 font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 rounded-xl hover:bg-slate-200 dark:hover:bg-white/10"
                            >
                                Close
                            </button>
                            <button
                                onClick={() => window.location.reload()}
                                className="flex-1 py-3 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2"
                            >
                                <RotateCcw size={16} /> Reload Page
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

        </div>
    );
};
