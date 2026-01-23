import React, { useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle, AlertCircle, Upload, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

function ResumeAnalyzer() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [file, setFile] = useState(null);

  const handleAnalyze = async () => {
    if (!resumeText.trim()) {
      toast({
        title: "Error",
        description: "Please paste your resume text",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(`${API}/resume/analyze`, {
        resume_text: resumeText,
      });

      setAnalysis(response.data.analysis);
      toast({
        title: "Success!",
        description: "Resume analyzed successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to analyze resume. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!file) {
      toast({
        title: "Error",
        description: "Please select a file to upload",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      const response = await axios.post(`${API}/resume/analyze-upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setAnalysis(response.data.analysis);
      toast({
        title: "Success!",
        description: "File analyzed successfully",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to analyze file. Please ensure it is a PDF or DOCX.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-testid="resume-analyzer-page"
    >
      <div className="mb-8">
        <h1
          className="text-3xl font-bold text-gray-900 mb-2"
          data-testid="page-title"
        >
          Resume Analyzer
        </h1>
        <p className="text-gray-600">
          Get expert AI feedback to improve your resume
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input */}
        <div>
          <Card data-testid="resume-input">
            <CardHeader>
              <CardTitle>Your Resume</CardTitle>
              <CardDescription>
                Upload your resume or paste the text below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="upload" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="upload">
                    <Upload className="w-4 h-4 mr-2" />
                    Upload File
                  </TabsTrigger>
                  <TabsTrigger value="text">
                    <FileText className="w-4 h-4 mr-2" />
                    Paste Text
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="upload" className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-500 transition-colors bg-gray-50">
                    <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    <Label htmlFor="file-upload" className="cursor-pointer">
                      <span className="mt-2 block text-sm font-semibold text-gray-900">
                        Upload a file
                      </span>
                      <Input
                        id="file-upload"
                        type="file"
                        accept=".pdf,.docx"
                        className="hidden"
                        onChange={(e) => setFile(e.target.files[0])}
                      />
                      <span className="mt-1 block text-sm text-gray-500">
                        PDF or DOCX up to 10MB
                      </span>
                    </Label>
                    {file && (
                      <div className="mt-4 p-2 bg-blue-50 text-blue-700 rounded text-sm flex items-center justify-center">
                         <FileText className="w-4 h-4 mr-2" />
                         {file.name}
                      </div>
                    )}
                  </div>
                  <Button
                    onClick={handleFileUpload}
                    disabled={loading || !file}
                    className="w-full"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Analyzing File...
                      </>
                    ) : (
                      "Analyze File"
                    )}
                  </Button>
                </TabsContent>

                <TabsContent value="text" className="space-y-4">
                  <div>
                    <Label htmlFor="resume_text" className="sr-only">Resume Text</Label>
                    <Textarea
                      id="resume_text"
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      placeholder="Paste your resume text here..."
                      rows={15}
                      className="font-mono text-sm"
                    />
                  </div>
                  <Button
                    onClick={handleAnalyze}
                    disabled={loading || !resumeText}
                    className="w-full"
                    size="lg"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Analyzing Text...
                      </>
                    ) : (
                      "Analyze Text"
                    )}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Analysis Results */}
        <div>
          <Card className="sticky top-20" data-testid="analysis-results">
            <CardHeader>
              <CardTitle>Analysis & Suggestions</CardTitle>
              <CardDescription>
                AI-powered insights to improve your resume
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analysis ? (
                <div className="space-y-6 animate-in fade-in duration-500">
                  {/* Score */}
                  <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                    <div className="text-5xl font-bold text-blue-600 mb-2">{analysis.score}/100</div>
                    <p className="text-gray-700 font-medium">{analysis.summary}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Strengths */}
                    <div className="space-y-3">
                       <h3 className="font-semibold text-green-700 flex items-center">
                          <CheckCircle className="w-5 h-5 mr-2" /> Strengths
                       </h3>
                       <ul className="space-y-2">
                          {analysis.strengths?.map((item, i) => (
                             <li key={i} className="text-sm text-gray-700 bg-green-50 p-2 rounded border border-green-100">{item}</li>
                          ))}
                       </ul>
                    </div>
                    {/* Improvements */}
                    <div className="space-y-3">
                       <h3 className="font-semibold text-amber-700 flex items-center">
                          <AlertCircle className="w-5 h-5 mr-2" /> Improvements
                       </h3>
                       <ul className="space-y-2">
                          {analysis.improvements?.map((item, i) => (
                             <li key={i} className="text-sm text-gray-700 bg-amber-50 p-2 rounded border border-amber-100">{item}</li>
                          ))}
                       </ul>
                    </div>
                  </div>

                  {/* Detailed Feedback */}
                  <div className="space-y-4">
                     <h3 className="font-semibold text-gray-900 border-b pb-2">Detailed Feedback</h3>
                     {analysis.detailed_feedback?.map((item, i) => (
                        <div key={i} className="bg-gray-50 p-4 rounded-lg">
                           <h4 className="font-medium text-blue-800 mb-1">{item.section}</h4>
                           <p className="text-sm text-gray-600">{item.feedback}</p>
                        </div>
                     ))}
                  </div>

                  {/* ATS Tips */}
                  <div>
                      <h3 className="font-semibold text-gray-900 mb-3">ATS Optimization</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {analysis.ats_tips?.map((tip, i) => (
                              <div key={i} className="text-sm text-gray-600 flex items-start">
                                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mt-1.5 mr-2 shrink-0"></div>
                                {tip}
                              </div>
                          ))}
                      </div>
                  </div>

                  {/* Keywords */}
                  {analysis.missing_keywords && (
                    <div className="bg-slate-800 text-white p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Recommended Keywords</h3>
                        <div className="flex flex-wrap gap-2">
                            {analysis.missing_keywords.map((kw, i) => (
                                <span key={i} className="px-2 py-1 bg-slate-700 rounded text-xs">{kw}</span>
                            ))}
                        </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="space-y-6 py-6">
                  <div
                    className="text-center text-gray-500"
                    data-testid="no-analysis-message"
                  >
                    <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>
                      Upload your resume or paste text to get expert feedback
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default ResumeAnalyzer;
