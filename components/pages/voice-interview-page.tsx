"use client";

import { useState, useEffect } from "react";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useInterview } from "@/contexts/interview-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, MicOff, ArrowLeft, Volume2 } from "lucide-react";
import { renderMarkdownToHTML } from "@/lib/markdown";

const getSpeechRecognition = () => {
  const SpeechRecognition =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;
  return SpeechRecognition ? new SpeechRecognition() : null;
};

export default function VoiceInterviewPage() {
  const router = useRouter();
  const { interviewData } = useInterview();
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<any>(null);
  const [lastSpokenText, setLastSpokenText] = useState("");
  const sessionIdRef = useRef<string | null>(null); // Declare a ref for sessionId
  const [summary, setSummary] = useState("");
  const [chatHistory, setChatHistory] = useState<
    {
      from: "user" | "ai";
      text: string;
      grade?: number | null;
      reasoning?: string | null;
    }[]
  >([]);
  const [pitch, setPitch] = useState(1);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);

  // Initialize the interview session STARTING THE INTERVIEW
  const initializeInterview = async () => {
    setIsLoading(true);
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL; // Access backend URL from .env
      const response = await fetch(`${backendUrl}/api/interview/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: interviewData.jobTitle,
          company: interviewData.company,
          mode: "voice", // Specify voice mode
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to start interview session");
      }

      const data = await response.json();
      setSessionId(data.sessionId);
      sessionIdRef.current = data.sessionId;
      console.log("Log session id:", data.sessionId);
      const id = data.sessionId;
      setSessionId(id);
      setAiResponse(data.initialMessage); // Set the initial AI message
      setChatHistory((prev) => [
        ...prev,
        { from: "ai", text: data.initialMessage },
      ]);
    } catch (error) {
      console.error("Error starting interview:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRespond = async (userResponse: string) => {
    console.log(
      " [handleRespond] preparing to send response to api:",
      userResponse
    );
    // if (!sessionId) return;

    setIsLoading(true);
    console.log("Sending user response to backend:", userResponse);

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
      console.log("backend url:", backendUrl);
      console.log("session id ref:", sessionIdRef.current);
      const response = await fetch(`${backendUrl}/api/interview/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionIdRef.current,
          userResponse,
          mode: "voice",
        }),
      });

      console.log(
        " [handleRespond] api call sent. we are waiting for response.."
      );

      if (!response.ok) {
        throw new Error("Failed to process response");
      }

      const data = await response.json();
      console.log("Received response from backend:", data);

      setChatHistory((prev) => [
        ...prev,
        {
          from: "user",
          text: userResponse,
          grade: data.grade ?? null,
          reasoning: data.reasoning ?? null,
        },
        {
          from: "ai",
          text: data.aiResponse,
        },
      ]);

      setAiResponse(data.aiResponse);
      setTranscript("");

      if (recognition && !isListening) {
        recognition.start();
        setIsListening(true);
      }
    } catch (error) {
      console.error("Error in handleRespond:", error);
      setAiResponse("Hmm... I couldn't process that. Try again?");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle microphone toggle (start/stop listening)
  const toggleListening = () => {
    if (!recognition) {
      alert("Speech Recognition not supported on this browser.");
      return;
    }

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  // End the interview session
  const handleEndInterview = async () => {
    if (!sessionId) return;

    setIsLoading(true);
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL; // Access backend URL from .env
      const response = await fetch(`${backendUrl}/api/interview/end`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!response.ok) {
        throw new Error("Failed to end interview session");
      }

      const data = await response.json();
      console.log("Interview Summary:", data.summary); // Handle the summary data
      setSummary(data.summary); //store the summary in state
    } catch (error) {
      console.error("Error ending interview:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Speak out AI response
  const speakText = (text: string) => {
    if (!text || "speechSynthesis" in window === false) return;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.pitch = pitch;
    utterance.rate = rate;
    utterance.volume = volume;

    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  };

  const speakResponse = () => {
    speakText(aiResponse);
    setLastSpokenText(aiResponse); // update last spoken manually
  };

  // Initialize interview when the component mounts
  useEffect(() => {
    if (!aiResponse || aiResponse === lastSpokenText) return;

    speakText(aiResponse);
    setLastSpokenText(aiResponse);
  }, [aiResponse, lastSpokenText]);

  //same thing
  useEffect(() => {
    const sr = getSpeechRecognition();
    if (!sr) return;

    sr.lang = "en-US";
    sr.continuous = false;
    sr.interimResults = false;

    sr.onresult = async (event: any) => {
      const userResponse = event.results[0][0].transcript;
      console.log("Recognized speech:", userResponse);
      setTranscript(userResponse);

      try {
        await handleRespond(userResponse); // Use the decoupled logic
      } catch (error) {
        console.error("Speech to backend failed:", error);
        setAiResponse("Hmm... I couldn't process that. Try again?");
      }
    };

    sr.onerror = (error: any) => {
      console.error("Speech recognition error:", error);
      setIsListening(false);
    };

    sr.onend = () => {
      setIsListening(false);
    };

    setRecognition(sr);
  }, []);

  //use effect to start interview
  useEffect(() => {
    initializeInterview();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push("/interview-mode")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Voice Interview</h1>
          <p className="text-sm text-gray-600">
            {interviewData.jobTitle}{" "}
            {interviewData.company && `at ${interviewData.company}`}
            <div className="mt-3 space-y-2">
              <div className="flex items-center space-x-2">
                <label className="text-sm w-16">Pitch</label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => {
                    const newPitch = parseFloat(e.target.value);
                    setPitch(newPitch);
                    speechSynthesis.cancel(); // Stop current speech
                    speakText(aiResponse); // Re-speak with new pitch
                    setLastSpokenText(aiResponse); // Sync spoken text
                  }}
                  className="w-full h-1 appearance-none bg-blue-200 rounded-md [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
                />
                <span className="text-xs w-8 text-right">
                  {pitch.toFixed(1)}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <label className="text-sm w-16">Rate</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={rate}
                  onChange={(e) => {
                    const newRate = parseFloat(e.target.value);
                    setRate(newRate);
                    speechSynthesis.cancel(); // Stop current speech
                    speakText(aiResponse); // Re-speak with new rate
                    setLastSpokenText(aiResponse);
                  }}
                  className="w-full h-1 appearance-none bg-blue-200 rounded-md [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
                />
                <span className="text-xs w-8 text-right">
                  {rate.toFixed(1)}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <label className="text-sm w-16">Volume</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => {
                    const newVolume = parseFloat(e.target.value);
                    setVolume(newVolume);
                    speechSynthesis.cancel(); // Stop current speech
                    speakText(aiResponse); // Re-speak with new volume
                    setLastSpokenText(aiResponse);
                  }}
                  className="w-full h-1 appearance-none bg-blue-200 rounded-md [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-600"
                />
                <span className="text-xs w-8 text-right">
                  {volume.toFixed(1)}
                </span>
              </div>
              <p className="text-sm text-gray-500 text-center">
                Adjust voice settings to match your preference.
              </p>
            </div>
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          {chatHistory.map((msg, idx) => {
            const isLastAI =
              msg.from === "ai" && idx === chatHistory.length - 1;
            const isAI = msg.from === "ai";

            return (
              <div
                key={idx}
                className={`flex mb-2 ${
                  isAI ? "justify-start" : "justify-end"
                } items-center gap-2`}
              >
                {!isAI && (
                  <div className="relative mr-2 group">
                    <span className="text-sm cursor-pointer">ℹ️</span>
                    <div className="absolute bottom-full mb-2 left-0 w-52 bg-white border border-gray-300 text-gray-800 text-xs p-2 rounded shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
                      {msg.grade == null ? (
                        <p>NULL</p>
                      ) : (
                        <>
                          <p>
                            <strong>Grade:</strong> {msg.grade}/10
                          </p>
                          <p>
                            <strong>Reason:</strong> {msg.reasoning}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <div
                  className={`max-w-[80%] p-4 rounded-lg ${
                    isAI
                      ? "bg-blue-50 text-blue-900"
                      : msg.grade == null
                      ? "bg-gray-100 text-gray-900"
                      : msg.grade < 5
                      ? "bg-red-100 text-red-900"
                      : "bg-green-100 text-green-900"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold">
                      {isAI ? "AI Interviewer" : "You"}
                    </span>

                    {isLastAI && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={speakResponse}
                        className="ml-2 p-1"
                      >
                        <Volume2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            );
          })}

          {/*
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-blue-800">
                AI Interviewer
              </span>
              <Button variant="ghost" size="sm" onClick={speakResponse}>
                <Volume2 className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-blue-900">{aiResponse}</p>
          </div>
          */}

          {transcript && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <span className="text-sm font-medium text-gray-800">
                Your Response
              </span>
              <p className="text-gray-900 mt-1">{transcript}</p>
            </div>
          )}

          <div className="flex justify-center">
            <Button
              onClick={toggleListening}
              className={`w-20 h-20 rounded-full ${
                isListening
                  ? "bg-red-500 hover:bg-red-600 animate-pulse"
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
              disabled={isLoading}
            >
              {isListening ? (
                <MicOff className="h-8 w-8" />
              ) : (
                <Mic className="h-8 w-8" />
              )}
            </Button>
          </div>

          <p className="text-center text-sm text-gray-600">
            {isListening ? "Listening... Tap to stop" : "Tap to speak"}
          </p>

          {isLoading && (
            <p className="text-center text-sm text-blue-600">
              AI is thinking...
            </p>
          )}
        </CardContent>
      </Card>

      {summary && (
        <Card className="mt-4">
          <CardContent className="p-6 space-y-4">
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-yellow-800">
                  Interview Summary
                </span>
              </div>
              <div
                className="prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdownToHTML(summary),
                }}
              />
            </div>
          </CardContent>
        </Card>
      )}

      <Button onClick={handleEndInterview} variant="outline" className="w-full">
        End Interview
      </Button>
    </div>
  );
}
