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
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  MapPin,
  Briefcase,
  DollarSign,
  ExternalLink,
  Building2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";
const API = `${BACKEND_URL}/api`;

function JobSearch() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [jobs, setJobs] = useState([]);

  const handleSearch = async (e) => {
    e.preventDefault();

    if (!query.trim()) {
      toast({
        title: "Error",
        description: "Please enter a job title or keyword",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post(`${API}/jobs/search`, {
        query: query,
        location: location || undefined,
        page: 1,
        num_pages: 1,
      });

      setJobs(response.data.data || []);

      if (!response.data.data || response.data.data.length === 0) {
        toast({
          title: "No Results",
          description: "No jobs found. Try different keywords.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to search jobs. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      data-testid="job-search-page"
    >
      <div className="mb-8">
        <h1
          className="text-3xl font-bold text-gray-900 mb-2"
          data-testid="page-title"
        >
          Job Search
        </h1>
        <p className="text-gray-600">
          Find your next opportunity with real-time job listings
        </p>
      </div>

      {/* Search Form */}
      <Card className="mb-8" data-testid="search-form">
        <CardHeader>
          <CardTitle>Search Jobs</CardTitle>
          <CardDescription>
            Enter job title, keywords, or company name
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="query">Job Title / Keywords</Label>
                <Input
                  id="query"
                  data-testid="input-job-query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g., Software Engineer, Data Scientist"
                  required
                />
              </div>
              <div>
                <Label htmlFor="location">Location (Optional)</Label>
                <Input
                  id="location"
                  data-testid="input-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., New York, Remote"
                />
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full md:w-auto"
              data-testid="search-jobs-btn"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Searching...
                </>
              ) : (
                "Search Jobs"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-4">
        {jobs.length > 0 && (
          <div className="mb-4">
            <p className="text-gray-600" data-testid="results-count">
              Found <span className="font-semibold">{jobs.length}</span> jobs
            </p>
          </div>
        )}

        {jobs.map((job, index) => (
          <Card
            key={job.job_id || index}
            className="hover:shadow-lg transition-shadow"
            data-testid={`job-card-${index}`}
          >
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div>
                    <h3
                      className="text-xl font-semibold text-gray-900 mb-1"
                      data-testid={`job-title-${index}`}
                    >
                      {job.job_title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                      {job.employer_name && (
                        <div
                          className="flex items-center gap-1"
                          data-testid={`job-company-${index}`}
                        >
                          <Building2 className="h-4 w-4" />
                          <span>{job.employer_name}</span>
                        </div>
                      )}
                      {job.job_city && job.job_state && (
                        <div
                          className="flex items-center gap-1"
                          data-testid={`job-location-${index}`}
                        >
                          <MapPin className="h-4 w-4" />
                          <span>
                            {job.job_city}, {job.job_state}
                          </span>
                        </div>
                      )}
                      {job.job_employment_type && (
                        <div className="flex items-center gap-1">
                          <Briefcase className="h-4 w-4" />
                          <span>{job.job_employment_type}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {job.job_description && (
                    <p
                      className="text-gray-700 line-clamp-3"
                      data-testid={`job-description-${index}`}
                    >
                      {job.job_description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {job.job_is_remote && (
                      <Badge variant="secondary">Remote</Badge>
                    )}
                    {job.job_min_salary && job.job_max_salary && (
                      <Badge
                        variant="outline"
                        className="flex items-center gap-1"
                      >
                        <DollarSign className="h-3 w-3" />
                        {job.job_min_salary.toLocaleString()} -{" "}
                        {job.job_max_salary.toLocaleString()}
                      </Badge>
                    )}
                    {job.job_posted_at_datetime_utc && (
                      <Badge variant="outline">
                        Posted{" "}
                        {new Date(
                          job.job_posted_at_datetime_utc
                        ).toLocaleDateString()}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex md:flex-col gap-2">
                  {job.job_apply_link && (
                    <Button
                      onClick={() => window.open(job.job_apply_link, "_blank")}
                      data-testid={`apply-btn-${index}`}
                    >
                      Apply Now
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </Button>
                  )}
                  {job.employer_logo && (
                    <img
                      src={job.employer_logo}
                      alt={job.employer_name}
                      className="h-12 w-12 object-contain rounded"
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {!loading && jobs.length === 0 && (
          <Card data-testid="no-results-message">
            <CardContent className="p-12 text-center text-gray-500">
              <Briefcase className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              <p>No jobs found. Try searching with different keywords.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default JobSearch;
