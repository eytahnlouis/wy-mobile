import apiClient from "./client";

type SupportServiceProps = {
  subject: string;
  description: string;
  /** Obligatoire pour un passager sans compte, pour que le support puisse répondre. */
  contact_email?: string;
};

export const supportService = {
  submitIssue: async ({ subject, description, contact_email }: SupportServiceProps) => {
    const response = await apiClient.post("/support/create-ticket/", {
      subject,
      description,
      ...(contact_email ? { contact_email } : {}),
    });
    return response.data;
  },
};
