import React, { forwardRef } from "react";

const CoverLetterPreview = forwardRef(({ letterData }, ref) => {
  if (!letterData) return null;

  const {
    candidate_info = {},
    recipient_info = {},
    subject,
    salutation,
    opening,
    body_paragraphs = [],
    closing,
    signoff,
  } = letterData;

  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div
      ref={ref}
      className="w-full bg-white p-12 shadow-lg max-w-[210mm] mx-auto min-h-[297mm] text-gray-800"
      style={{ fontFamily: "Inter, sans-serif", fontSize: "11pt", lineHeight: "1.6" }}
    >
      {/* Header / Contact Info */}
      <div className="mb-8 border-b pb-4">
        <h1 className="text-2xl font-bold text-gray-900 uppercase tracking-wide">
          {candidate_info.name || "Your Name"}
        </h1>
        <div className="text-sm text-gray-600 mt-1 space-y-0.5">
          {candidate_info.email && <p>{candidate_info.email}</p>}
          {candidate_info.phone && <p>{candidate_info.phone}</p>}
          {candidate_info.address && <p>{candidate_info.address}</p>}
        </div>
      </div>

      {/* Date */}
      <div className="mb-8 text-gray-700">{currentDate}</div>

      {/* Recipient Info */}
      <div className="mb-8 text-gray-700">
        <p className="font-semibold text-gray-900">{recipient_info.name || "Hiring Manager"}</p>
        <p>{recipient_info.company}</p>
        <p className="whitespace-pre-line">{recipient_info.address}</p>
      </div>

      {/* Subject */}
      {subject && (
        <div className="mb-6 font-semibold text-gray-900 underline underline-offset-2">
          RE: {subject}
        </div>
      )}

      {/* Salutation */}
      <div className="mb-4">{salutation}</div>

      {/* Content */}
      <div className="space-y-4 text-justify">
        {opening && <p>{opening}</p>}
        
        {body_paragraphs.map((para, index) => (
          <p key={index}>{para}</p>
        ))}

        {closing && <p>{closing}</p>}
      </div>

      {/* Sign-off */}
      <div className="mt-8">
        <p>{signoff}</p>
        <div className="h-16"></div> {/* Space for signature */}
        <p className="font-semibold text-gray-900">{candidate_info.name}</p>
      </div>
    </div>
  );
});

export default CoverLetterPreview;
