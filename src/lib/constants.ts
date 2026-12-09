export const CONTACT_EMAILS = [
  "u24cse1060@cit.ac.in",
  "jonakp.thakuria@gmail.com",
];

export const QUALIFICATIONS = [
  "10+2 High School graduate",
  "Under Graduate",
  "Post Graduate",
  "PhD+ Scholar",
  "Linguistics Scholar",
  "Literature Personal (Poet, Writer, Singer, etc)",
];

export const RELATED_LANGUAGES = [
  "Rongdani Rabha",
  "Pati Rabha",
  "Matrai Rabha",
  "Songga Rabha",
  "Banai Kocho",
  "Pani Kocho",
  "Tintikiya Kocho",
  "Dasgaoniya Kocho",
  "Harigaya Kocho",
  "Rajbongshi (Lower Assam dialects of Kamtapuri except Modern Goalpara)",
  "Kamtapuri (North Bengal dialects)",
  "Assamese",
  "Bengali",
  "Goalparia (North Bengal dialect of Kamatapuri)",
  "Bodo",
  "Nepali",
  "Hajong",
  "Garo",
  "Atong",
  "Kamrupi Assamese",
];

export interface ConsentPayload {
  consent_voluntary: boolean;
  consent_textual_data: boolean;
  consent_academic_reuse: boolean;
  age_confirmation: string;
  is_anonymous: boolean;
  optional_name: string;
  credit_in_publications: boolean;
}