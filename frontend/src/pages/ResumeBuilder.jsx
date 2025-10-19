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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, Trash2, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

function ResumeBuilder() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [generatedResume, setGeneratedResume] = useState("");

  const [personalInfo, setPersonalInfo] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    summary: "",
  });

  const [workExperience, setWorkExperience] = useState([
    {
      company: "",
      position: "",
      duration: "",
      description: "",
    },
  ]);

  const [education, setEducation] = useState([
    {
      school: "",
      degree: "",
      year: "",
    },
  ]);

  const [skills, setSkills] = useState("");

  const addWorkExperience = () => {
    setWorkExperience([
      ...workExperience,
      { company: "", position: "", duration: "", description: "" },
    ]);
  };

  const removeWorkExperience = (index) => {
    setWorkExperience(workExperience.filter((_, i) => i !== index));
  };

  const addEducation = () => {
    setEducation([...education, { school: "", degree: "", year: "" }]);
  };

  const removeEducation = (index) => {
    setEducation(education.filter((_, i) => i !== index));
  };

  const handleGenerate = async () => {
    try {
      setLoading(true);
      const response = await axios.post(`${API}/resume/generate`, {
        personal_info: personalInfo,
        work_experience: workExperience,
        education: education,
        skills: skills.split(",").map((s) => s.trim()),
      });

      setGeneratedResume(response.data.resume);
      toast({
        title: "Success!",
        description: "Resume generated successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate resume. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!generatedResume) return;

    // Create a blob with the resume content
    const blob = new Blob([generatedResume], { type: "text/plain" });

    // Create a download link
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${personalInfo.name || "resume"}.txt`;

    // Trigger the download
    document.body.appendChild(link);
    link.click();

    // Clean up
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: "Download Started",
      description: "Your resume has been downloaded successfully",
    });
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-testid="resume-builder-page"
    >
      <div className="mb-8">
        <h1
          className="text-3xl font-bold text-gray-900 mb-2"
          data-testid="page-title"
        >
          AI Resume Builder
        </h1>
        <p className="text-gray-600">
          Create a professional resume with AI assistance
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Form */}
        <div className="space-y-6">
          {/* Personal Information */}
          <Card data-testid="personal-info-section">
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Enter your basic details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  data-testid="input-name"
                  value={personalInfo.name}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, name: e.target.value })
                  }
                  placeholder="John Doe"
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  data-testid="input-email"
                  type="email"
                  value={personalInfo.email}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, email: e.target.value })
                  }
                  placeholder="john@example.com"
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  data-testid="input-phone"
                  value={personalInfo.phone}
                  onChange={(e) =>
                    setPersonalInfo({ ...personalInfo, phone: e.target.value })
                  }
                  placeholder="+1 234 567 8900"
                />
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  data-testid="input-location"
                  value={personalInfo.location}
                  onChange={(e) =>
                    setPersonalInfo({
                      ...personalInfo,
                      location: e.target.value,
                    })
                  }
                  placeholder="New York, NY"
                />
              </div>
              <div>
                <Label htmlFor="summary">Professional Summary</Label>
                <Textarea
                  id="summary"
                  data-testid="input-summary"
                  value={personalInfo.summary}
                  onChange={(e) =>
                    setPersonalInfo({
                      ...personalInfo,
                      summary: e.target.value,
                    })
                  }
                  placeholder="Brief summary of your professional background"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Work Experience */}
          <Card data-testid="work-experience-section">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Work Experience</CardTitle>
                  <CardDescription>Add your work history</CardDescription>
                </div>
                <Button
                  onClick={addWorkExperience}
                  size="sm"
                  data-testid="add-work-experience-btn"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {workExperience.map((exp, index) => (
                <div
                  key={index}
                  className="p-4 border rounded-lg space-y-4"
                  data-testid={`work-exp-${index}`}
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Experience {index + 1}</h4>
                    {workExperience.length > 1 && (
                      <Button
                        onClick={() => removeWorkExperience(index)}
                        size="sm"
                        variant="destructive"
                        data-testid={`remove-work-exp-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Input
                    value={exp.company}
                    onChange={(e) => {
                      const newExp = [...workExperience];
                      newExp[index].company = e.target.value;
                      setWorkExperience(newExp);
                    }}
                    placeholder="Company Name"
                  />
                  <Input
                    value={exp.position}
                    onChange={(e) => {
                      const newExp = [...workExperience];
                      newExp[index].position = e.target.value;
                      setWorkExperience(newExp);
                    }}
                    placeholder="Position"
                  />
                  <Input
                    value={exp.duration}
                    onChange={(e) => {
                      const newExp = [...workExperience];
                      newExp[index].duration = e.target.value;
                      setWorkExperience(newExp);
                    }}
                    placeholder="2020 - Present"
                  />
                  <Textarea
                    value={exp.description}
                    onChange={(e) => {
                      const newExp = [...workExperience];
                      newExp[index].description = e.target.value;
                      setWorkExperience(newExp);
                    }}
                    placeholder="Describe your responsibilities and achievements"
                    rows={3}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Education */}
          <Card data-testid="education-section">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Education</CardTitle>
                  <CardDescription>
                    Add your educational background
                  </CardDescription>
                </div>
                <Button
                  onClick={addEducation}
                  size="sm"
                  data-testid="add-education-btn"
                >
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {education.map((edu, index) => (
                <div
                  key={index}
                  className="p-4 border rounded-lg space-y-4"
                  data-testid={`education-${index}`}
                >
                  <div className="flex justify-between items-center">
                    <h4 className="font-medium">Education {index + 1}</h4>
                    {education.length > 1 && (
                      <Button
                        onClick={() => removeEducation(index)}
                        size="sm"
                        variant="destructive"
                        data-testid={`remove-education-${index}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  <Input
                    value={edu.school}
                    onChange={(e) => {
                      const newEdu = [...education];
                      newEdu[index].school = e.target.value;
                      setEducation(newEdu);
                    }}
                    placeholder="School/University Name"
                  />
                  <Input
                    value={edu.degree}
                    onChange={(e) => {
                      const newEdu = [...education];
                      newEdu[index].degree = e.target.value;
                      setEducation(newEdu);
                    }}
                    placeholder="Degree/Certification"
                  />
                  <Input
                    value={edu.year}
                    onChange={(e) => {
                      const newEdu = [...education];
                      newEdu[index].year = e.target.value;
                      setEducation(newEdu);
                    }}
                    placeholder="Graduation Year"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card data-testid="skills-section">
            <CardHeader>
              <CardTitle>Skills</CardTitle>
              <CardDescription>
                Enter your skills (comma-separated)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                data-testid="input-skills"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="JavaScript, React, Node.js, Python, SQL"
                rows={4}
              />
            </CardContent>
          </Card>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full"
            size="lg"
            data-testid="generate-resume-btn"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Generating...
              </>
            ) : (
              "Generate Resume with AI"
            )}
          </Button>
        </div>

        {/* Preview */}
        <div>
          <Card className="sticky top-20" data-testid="resume-preview">
            <CardHeader>
              <CardTitle>Resume Preview</CardTitle>
              <CardDescription>
                Your AI-generated resume will appear here
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generatedResume ? (
                <div className="space-y-4">
                  <div
                    className="prose max-w-none whitespace-pre-wrap"
                    data-testid="generated-resume-content"
                  >
                    {generatedResume}
                  </div>
                  <Button
                    onClick={handleDownload}
                    className="w-full"
                    data-testid="download-resume-btn"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Resume
                  </Button>
                </div>
              ) : (
                <div
                  className="text-center py-12 text-gray-500"
                  data-testid="no-resume-message"
                >
                  Fill in your information and click "Generate Resume" to see
                  your AI-powered resume
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default ResumeBuilder;
