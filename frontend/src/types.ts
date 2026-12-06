export type UrgencyLevel = 'critical' | 'urgent' | 'moderate' | 'lower';

export interface Condition {
  id: string;
  name: string;
  urgency: UrgencyLevel;
  confidence: number;
  description: string;
  recommendedActions: string[];
  firstAid: string[];
  warnings: string[];
  relatedConditions?: string[];
}

export interface EmergencyCase {
  id: string;
  caseId: string;
  symptoms: string;
  voiceTranscript: string;
  conditionName: string;
  urgencyLevel: UrgencyLevel;
  confidence: number;
  recommendedActions: string[];
  firstAidSteps: string[];
  warnings: string[];
  hospitalId: string | null;
  status: 'active' | 'acknowledged' | 'resolved';
  patientName: string;
  patientAge: number | null;
  location: string;
  createdAt: string;
  updatedAt: string;
  photoUrl?: string | null;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  phone: string;
  emergencyPhone: string;
  distanceKm: number;
  calculatedDistance?: number;
  departments: string[];
  availableBeds: number;
  totalBeds: number;
  erStatus: 'open' | 'limited' | 'full';
  waitTimeMin: number;
  specialties: string[];
  lat: number | null;
  lng: number | null;
}

export interface Appointment {
  id: string;
  patient_name: string;
  patient_email: string;
  doctor_id: string;
  doctor_name?: string;
  symptoms: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
  meet_link?: string;
  created_at: string;
  ended_at?: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  status: 'available' | 'busy' | 'offline';
  meetUrl: string;
  avatarUrl?: string;
  createdAt?: string;
}

export interface Consultation {
  id: string;
  doctorId: string;
  patientName: string;
  status: 'active' | 'completed';
  createdAt: string;
  endedAt?: string | null;
}

export interface VoiceHealthReport {
  summary: string;
  possible_conditions: Array<{
    name: string;
    probability: string;
  }>;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  recommended_specialist: string;
  first_aid: string[];
  ambulance_required: boolean;
  reason: string;
  next_steps: string[];
  disclaimer: string;
}
