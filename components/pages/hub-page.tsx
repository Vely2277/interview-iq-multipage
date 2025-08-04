"use client";

import type React from "react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, TrendingUp, Users, DollarSign, Briefcase } from "lucide-react";
import { renderMarkdownToHTML } from "@/lib/markdown";
import DOMPurify from "dompurify";

function stripHTML(html: string): string {
  const cleanHTML = DOMPurify.sanitize(html);
  const doc = new DOMParser().parseFromString(cleanHTML, "text/html");
  return doc.body.textContent || "";
}

export default function HubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [insights, setInsights] = useState<any>(null);
  const [jobResults, setJobResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setError(null);
    setInsights(null);
    setJobResults([]);

    let userLocation = "Remote"; //fallback for userLocation incase ip geolocation fails
    let userCountry = "gb"; // fallback for country incase ip geolocation fails

    try {
      // Step 1: Detect user location via IP
      const geoRes = await fetch("https://ipapi.co/json/");
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo.city) {
          userLocation = geo.city;
        } else if (geo.region) {
          userLocation = geo.region;
        } else if (geo.country_name) {
          userLocation = geo.country_name;
        }
        if (geo?.country_code) {
          userCountry = geo.country_code.toLowerCase();
        }
      }
    } catch (err) {
      console.warn("🌍 Location detection failed:", err);
      // location stays "Remote"
    }

    try {
      // Step 2: Fetch Insights
      const insightsResponse = await fetch(
        `${backendUrl}/api/hub/insights?role=${encodeURIComponent(
          searchQuery
        )}`,
        { method: "GET" }
      );

      if (!insightsResponse.ok) {
        const errorData = await insightsResponse.json();
        throw new Error(errorData.error || "Failed to fetch insights");
      }
      const insightsData = await insightsResponse.json();
      setInsights(insightsData);

      // Step 3: Fetch Job Search Results
      const searchResponse = await fetch(
        `${backendUrl}/api/hub/search?q=${encodeURIComponent(
          searchQuery
        )}&location=${encodeURIComponent(
          userLocation
        )}&country=${encodeURIComponent(
          userCountry
        )}&level=All levels&type=Full-time`,
        { method: "GET" }
      );

      if (!searchResponse.ok) {
        const searchErrorData = await searchResponse.json();
        throw new Error(
          searchErrorData.error || "Failed to fetch job search results"
        );
      }

      const searchData = await searchResponse.json();
      setJobResults(searchData.jobs || []);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Career Hub</h1>
        <p className="text-gray-600">
          Get AI-powered insights into the job market for any role
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Type any role (e.g. Data Analyst)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <Button onClick={handleSearch} disabled={isLoading}>
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-600">
              Fetching career insights and job listings...
            </p>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      )}

      {insights && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <span>Market Overview: {insights.role}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <Users className="h-6 w-6 mx-auto mb-2 text-green-600" />
                  <p className="font-semibold text-green-800">Market Demand</p>
                  <p className="text-green-600">{insights.marketDemand}</p>
                </div>
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <DollarSign className="h-6 w-6 mx-auto mb-2 text-blue-600" />
                  <p className="font-semibold text-blue-800">Salary Range</p>
                  <p className="text-blue-600 text-sm">
                    {insights.averageSalary}
                  </p>
                </div>
              </div>
              <div
                className="prose dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{
                  __html: renderMarkdownToHTML(insights.summary),
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Common Requirements</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {insights.commonRequirements.map(
                  (req: string, index: number) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-700">{req}</span>
                    </div>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {jobResults.length > 0 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Briefcase className="h-5 w-5 text-purple-600" />
                <span>Job Listings for "{searchQuery}"</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4"></div>
              {jobResults.map((job, index) => {
                const jobLink =
                  job.applyLink || job.url || job.link || job.jobUrl;
                const safeDescription = stripHTML(job.description || "");

                return (
                  <div key={index} className="border rounded-lg p-4 space-y-2">
                    <h2 className="text-xl font-bold text-gray-900">
                      {job.title}
                    </h2>

                    <p className="text-gray-800 font-semibold">
                      {job.company} &bull; {job.location}
                    </p>

                    {job.salary && (
                      <p className="text-blue-600 font-medium">{job.salary}</p>
                    )}

                    {safeDescription && (
                      <p className="text-gray-700 text-sm">
                        {safeDescription.slice(0, 150)}
                        {safeDescription.length > 150 ? "…" : ""}
                      </p>
                    )}

                    {jobLink && (
                      <a
                        href={jobLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-2 px-4 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                      >
                        Apply
                      </a>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
