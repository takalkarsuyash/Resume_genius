import React, { forwardRef } from "react";
import { Mail, Phone, MapPin, Linkedin, Globe } from "lucide-react";

const ResumePreview = forwardRef(({ resumeData }, ref) => {
  if (!resumeData) return null;

  const { personal_info, work_experience, education, skills, additional_info } = resumeData;

  return (
    <div ref={ref} className="w-full bg-white p-8 shadow-lg max-w-[210mm] mx-auto min-h-[297mm] text-gray-800" style={{ fontFamily: 'Inter, sans-serif' }}>
      {/* Header */}
      <header className="border-b-2 border-gray-800 pb-6 mb-6">
        <h1 className="text-4xl font-bold text-gray-900 mb-2 uppercase tracking-wide">{personal_info.name}</h1>
        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
          {personal_info.email && (
            <div className="flex items-center gap-1">
              <Mail className="w-4 h-4" />
              <span>{personal_info.email}</span>
            </div>
          )}
          {personal_info.phone && (
            <div className="flex items-center gap-1">
              <Phone className="w-4 h-4" />
              <span>{personal_info.phone}</span>
            </div>
          )}
          {personal_info.location && (
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              <span>{personal_info.location}</span>
            </div>
          )}
        </div>
        {personal_info.summary && (
          <p className="mt-4 text-gray-700 leading-relaxed max-w-2xl">
            {personal_info.summary}
          </p>
        )}
      </header>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6">
        
        {/* Experience */}
        {work_experience && work_experience.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-gray-900 border-b border-gray-300 pb-2 mb-4 uppercase tracking-wider">
              Work Experience
            </h2>
            <div className="space-y-6">
              {work_experience.map((job, index) => (
                <div key={index}>
                  <div className="flex justify-between items-baseline mb-1">
                    <h3 className="text-lg font-semibold text-gray-900">{job.position}</h3>
                    <span className="text-sm font-medium text-gray-500 whitespace-nowrap bg-gray-100 px-2 py-1 rounded">{job.duration}</span>
                  </div>
                  <div className="text-base font-medium text-gray-700 mb-2">{job.company}</div>
                  {job.description && Array.isArray(job.description) && (
                    <ul className="list-disc list-outside ml-5 space-y-1 text-sm text-gray-600">
                      {job.description.map((point, i) => (
                        <li key={i}>{point}</li>
                      ))}
                    </ul>
                  )}
                  {job.description && !Array.isArray(job.description) && (
                     <p className="text-sm text-gray-600">{job.description}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Education */}
        {education && education.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-gray-900 border-b border-gray-300 pb-2 mb-4 uppercase tracking-wider">
              Education
            </h2>
            <div className="space-y-4">
              {education.map((edu, index) => (
                <div key={index} className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{edu.school}</h3>
                    <p className="text-gray-700">{edu.degree}</p>
                  </div>
                  <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-1 rounded">{edu.year}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skills */}
        {skills && skills.length > 0 && (
          <section>
             <h2 className="text-xl font-bold text-gray-900 border-b border-gray-300 pb-2 mb-4 uppercase tracking-wider">
              Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill, index) => (
                <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium border border-gray-200">
                  {skill}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Additional Info */}
        {additional_info && (
          <section>
            <h2 className="text-xl font-bold text-gray-900 border-b border-gray-300 pb-2 mb-4 uppercase tracking-wider">
              Additional Info
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              {additional_info}
            </p>
          </section>
        )}
      </div>
    </div>
  );
});

export default ResumePreview;
