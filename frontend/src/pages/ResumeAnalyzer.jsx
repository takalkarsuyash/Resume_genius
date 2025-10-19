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
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

function ResumeAnalyzer() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [analysis, setAnalysis] = useState("");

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
                Paste your resume text below for analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="resume_text">Resume Text</Label>
                <Textarea
                  id="resume_text"
                  data-testid="input-resume-text"
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="Paste your resume here..."
                  rows={20}
                  className="font-mono text-sm"
                />
              </div>
              <Button
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full"
                size="lg"
                data-testid="analyze-resume-btn"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  "Analyze Resume with AI"
                )}
              </Button>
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
                <div className="space-y-4">
                  <div
                    className="prose max-w-none whitespace-pre-wrap"
                    data-testid="analysis-content"
                  >
                    {analysis}
                  </div>
                </div>
              ) : (
                <div className="space-y-6 py-6">
                  <div
                    className="text-center text-gray-500"
                    data-testid="no-analysis-message"
                  >
                    <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>
                      Paste your resume and click "Analyze" to get expert
                      feedback
                    </p>
                  </div>

                  <div className="space-y-4 pt-6 border-t">
                    <h3 className="font-semibold text-gray-900">
                      What we analyze:
                    </h3>
                    <ul className="space-y-3">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          Overall assessment and scoring
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          Strengths and areas for improvement
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          Section-by-section recommendations
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          ATS optimization tips
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          Keyword suggestions
                        </span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700">
                          Formatting and structure advice
                        </span>
                      </li>
                    </ul>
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
