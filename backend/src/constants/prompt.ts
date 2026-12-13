import { z } from "zod";

const atsTipSchema = z.object({
  type: z.enum(["good", "improve"]),
  tip: z.string().min(1),
});

const detailedTipSchema = z.object({
  type: z.enum(["good", "improve"]),
  tip: z.string().min(1),
  explanation: z.string().min(1),
});

const scoreSchema = z.number().min(0).max(100);

export const FeedbackSchema = z.object({
  overallScore: scoreSchema,
  ATS: z.object({
    score: scoreSchema,
    tips: z.array(atsTipSchema),
  }),
  toneAndStyle: z.object({
    score: scoreSchema,
    tips: z.array(detailedTipSchema),
  }),
  content: z.object({
    score: scoreSchema,
    tips: z.array(detailedTipSchema),
  }),
  structure: z.object({
    score: scoreSchema,
    tips: z.array(detailedTipSchema),
  }),
  skills: z.object({
    score: scoreSchema,
    tips: z.array(detailedTipSchema),
  }),
});

export type Feedback = z.infer<typeof FeedbackSchema>;

export const AIResponseFormat = `
interface Feedback {
  overallScore: number; // 0 to 100
  ATS: {
    score: number; // 0 to 100, rate based on ATS suitability
    tips: {
      type: "good" | "improve";
      tip: string; // give 3-4 tips
    }[];
  };
  toneAndStyle: {
    score: number; // 0 to 100
    tips: {
      type: "good" | "improve";
      tip: string; // short title for the explanation
      explanation: string; // detailed explanation
    }[]; // give 3-4 tips
  };
  content: {
    score: number; // 0 to 100
    tips: {
      type: "good" | "improve";
      tip: string; // short title for the explanation
      explanation: string; // detailed explanation
    }[]; // give 3-4 tips
  };
  structure: {
    score: number; // 0 to 100
    tips: {
      type: "good" | "improve";
      tip: string; // short title for the explanation
      explanation: string; // detailed explanation
    }[]; // give 3-4 tips
  };
  skills: {
    score: number; // 0 to 100
    tips: {
      type: "good" | "improve";
      tip: string; // short title for the explanation
      explanation: string; // detailed explanation
    }[]; // give 3-4 tips
  };
}`;

export function prepareInstructions({
  jobTitle,
  jobDescription,
}: {
  jobTitle: string;
  jobDescription: string;
}): string {
  return `You are an expert in ATS (Applicant Tracking System) and resume analysis.
Please analyze and rate this resume and suggest how to improve it.
The rating can be low if the resume is bad.
Be thorough and detailed. Don't be afraid to point out any mistakes or areas for improvement.
If there is a lot to improve, don't hesitate to give low scores. This is to help the user to improve their resume.
If available, use the job description for the job user is applying to to give more detailed feedback.
If provided, take the job description into consideration.
The job title is: ${jobTitle}
The job description is: ${jobDescription}
Provide the feedback using the following format: ${AIResponseFormat}
Return the analysis as a JSON object, without any other text and without markdown backticks.
Do not include any other text or comments.`;
}
