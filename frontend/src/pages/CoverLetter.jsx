import React, { useState, useRef } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Download, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useReactToPrint } from "react-to-print";
import CoverLetterPreview from "@/components/CoverLetterPreview";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

function CoverLetter() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [generatedLetter, setGeneratedLetter] = useState(null);
  const componentRef = useRef();

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: "My Cover Letter",
  });

  const [formData, setFormData] = useState({
    job_title: "",
    company_name: "",
    job_description: "",
    resume_text: "",
    additional_notes: "",
  });

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleGenerate = async () => {
    if (
      !formData.job_title ||
      !formData.company_name ||
      !formData.job_description
    ) {
      toast({
        title: "Error",
        description:
          "Please fill in job title, company name, and job description",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(
        `${API}/coverletter/generate`,
        formData
      );

      setGeneratedLetter(response.data.cover_letter);
      toast({
        title: "Success!",
        description: "Cover letter generated successfully",
      });
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to generate cover letter. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-testid="cover-letter-page"
    >
      <div className="mb-8">
        <h1
          className="text-3xl font-bold text-gray-900 mb-2"
          data-testid="page-title"
        >
          Cover Letter Generator
        </h1>
        <p className="text-gray-600">
          Create personalized cover letters with AI
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <div className="space-y-6">
          <Card data-testid="cover-letter-form">
            <CardHeader>
              <CardTitle>Job Details</CardTitle>
              <CardDescription>
                Enter information about the job you're applying for
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="job_title">Job Title *</Label>
                <Input
                  id="job_title"
                  data-testid="input-job-title"
                  value={formData.job_title}
                  onChange={(e) => handleChange("job_title", e.target.value)}
                  placeholder="Software Engineer"
                  required
                />
              </div>
              <div>
                <Label htmlFor="company_name">Company Name *</Label>
                <Input
                  id="company_name"
                  data-testid="input-company-name"
                  value={formData.company_name}
                  onChange={(e) => handleChange("company_name", e.target.value)}
                  placeholder="Tech Corp Inc."
                  required
                />
              </div>
              <div>
                <Label htmlFor="job_description">Job Description *</Label>
                <Textarea
                  id="job_description"
                  data-testid="input-job-description"
                  value={formData.job_description}
                  onChange={(e) =>
                    handleChange("job_description", e.target.value)
                  }
                  placeholder="Paste the job description here..."
                  rows={6}
                  required
                />
              </div>
            </CardContent>
          </Card>

          <Card data-testid="candidate-info">
            <CardHeader>
              <CardTitle>Your Information</CardTitle>
              <CardDescription>Tell us about your background</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="resume_text">Resume / Background</Label>
                <Textarea
                  id="resume_text"
                  data-testid="input-resume-text"
                  value={formData.resume_text}
                  onChange={(e) => handleChange("resume_text", e.target.value)}
                  placeholder="Paste your resume or summarize your relevant experience..."
                  rows={8}
                />
              </div>
              <div>
                <Label htmlFor="additional_notes">
                  Additional Notes (Optional)
                </Label>
                <Textarea
                  id="additional_notes"
                  data-testid="input-additional-notes"
                  value={formData.additional_notes}
                  onChange={(e) =>
                    handleChange("additional_notes", e.target.value)
                  }
                  placeholder="Any specific points you want to highlight?"
                  rows={4}
                />
              </div>
            </CardContent>
          </Card>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full"
            size="lg"
            data-testid="generate-cover-letter-btn"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Generating...
              </>
            ) : (
              "Generate Cover Letter with AI"
            )}
          </Button>
        </div>

        {/* Preview */}
        <div>
          <Card className="sticky top-20" data-testid="cover-letter-preview">
            <CardHeader>
              <CardTitle>Cover Letter Preview</CardTitle>
              <CardDescription>
                Your AI-generated cover letter will appear here
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generatedLetter ? (
                <div className="space-y-4">
                  <div className="border rounded-lg overflow-hidden bg-gray-100 p-4">
                     <div className="overflow-auto max-h-[800px]">
                        <CoverLetterPreview ref={componentRef} letterData={generatedLetter} />
                     </div>
                  </div>
                  <Button 
                    onClick={handlePrint} 
                    className="w-full" 
                    data-testid="download-letter-btn"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                </div>
              ) : (
                <div
                  className="text-center py-12 text-gray-500"
                  data-testid="no-letter-message"
                >
                  Fill in the job details and your information, then click
                  "Generate" to create your personalized cover letter
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default CoverLetter;
