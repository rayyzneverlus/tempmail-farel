export interface MessageSummary {
  id: number;
  from: string;
  subject: string;
  date: string;
}

export interface MessageDetail extends MessageSummary {
  content: string;
  textBody: string;
  body: string;
  attachments: Attachment[];
}

export interface Attachment {
  filename: string;
  contentType: string;
  size: number;
}

export interface Mailbox {
  address: string;
  login: string;
  domain: string;
}
