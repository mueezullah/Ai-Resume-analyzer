import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import {
  FeedbackSchema,
  prepareInstructions,
  type Feedback,
} from "../constants/prompt.js";
import { HttpError } from "../utils/httpError.js";

const MOCK_FEEDBACK: Feedback = {
  overallScore: 78,
  ATS: {
    score: 80,
    tips: [
      {
        type: "good",
        tip: "Uses standard section headings that ATS parsers recognize cleanly.",
      },
      {
        type: "improve",
        tip: "Include more exact keywords from the target job description.",
      },
      {
        type: "improve",
        tip: "Avoid multi-column layouts or decorative icons near key skills.",
      },
    ],
  },
  toneAndStyle: {
    score: 82,
    tips: [
      {
        type: "good",
        tip: "Strong action verbs",
        explanation:
          "Bullet points consistently start with clear action verbs such as Built, Led, and Optimized.",
      },
      {
        type: "improve",
        tip: "Quantify more outcomes",
        explanation:
          "Several achievements describe responsibilities without metrics. Add percentages, latency reductions, or user counts where possible.",
      },
      {
        type: "good",
        tip: "Concise phrasing",
        explanation:
          "Sentences are direct and easy for recruiters to scan quickly.",
      },
    ],
  },
  content: {
    score: 76,
    tips: [
      {
        type: "good",
        tip: "Relevant project experience",
        explanation:
          "Projects align well with the target role and demonstrate end-to-end ownership.",
      },
      {
        type: "improve",
        tip: "Tailor summary to the role",
        explanation:
          "Add a 2-line summary at the top connecting your strongest experience directly to the job requirements.",
      },
      {
        type: "improve",
        tip: "Highlight system impact",
        explanation:
          "Clarify your individual contribution in team projects and the measurable business result.",
      },
    ],
  },
  structure: {
    score: 79,
    tips: [
      {
        type: "good",
        tip: "Logical section order",
        explanation:
          "Experience, projects, skills, and education follow a clean reverse-chronological structure.",
      },
      {
        type: "improve",
        tip: "Consistent date formatting",
        explanation:
          "Standardize month/year formatting across all entries for visual consistency.",
      },
      {
        type: "good",
        tip: "Readable spacing",
        explanation:
          "Margins and whitespace keep the resume scannable without feeling cramped.",
      },
    ],
  },
  skills: {
    score: 75,
    tips: [
      {
        type: "good",
        tip: "Core stack clearly listed",
        explanation:
          "Primary languages and frameworks are grouped logically and easy to locate.",
      },
      {
        type: "improve",
        tip: "Prioritize role-specific tools",
        explanation:
          "Move the technologies most relevant to the job description to the front of the skills section.",
      },
      {
        type: "improve",
        tip: "Remove outdated or trivial tools",
        explanation:
          "Keep the skills list focused on production-relevant technologies.",
      },
    ],
  },
};

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch?.[1] ? fenceMatch[1].trim() : trimmed;
}

const geminiClient = env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY })
  : null;

async function requestGeminiAnalysis(
  pdfBuffer: Buffer,
  prompt: string
): Promise<Feedback> {
  if (!geminiClient) {
    throw new HttpError(502, "AI analysis service is not configured");
  }

  let responseText: string | undefined;
  try {
    const response = await geminiClient.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: pdfBuffer.toString("base64"),
                mimeType: "application/pdf",
              },
            },
            { text: prompt },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });
    responseText = response.text;
  } catch (err) {
    console.error("Gemini API call failed:", err);
    throw new HttpError(502, "AI analysis service is unavailable");
  }

  if (!responseText) {
    throw new Error("Empty response from AI provider");
  }

  const cleaned = stripMarkdownFences(responseText);
  const parsedJson: unknown = JSON.parse(cleaned);
  return FeedbackSchema.parse(parsedJson);
}

export async function analyzeResumeWithAI({
  pdfBuffer,
  jobTitle,
  jobDescription,
}: {
  pdfBuffer: Buffer;
  jobTitle: string;
  jobDescription: string;
}): Promise<Feedback> {
  if (env.AI_MOCK) {
    return MOCK_FEEDBACK;
  }

  const prompt = prepareInstructions({ jobTitle, jobDescription });

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await requestGeminiAnalysis(pdfBuffer, prompt);
    } catch (err) {
      if (err instanceof HttpError) {
        throw err;
      }
      if (attempt === 1) {
        console.error("AI response parse/validation failed after retry:", err);
        throw new HttpError(
          502,
          "Failed to parse structured feedback from AI service"
        );
      }
    }
  }

  throw new HttpError(502, "Failed to analyze resume");
}
