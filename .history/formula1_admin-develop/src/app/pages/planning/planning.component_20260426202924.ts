import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

declare var bootstrap: any;

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {
  schedules: any[] = []; 
  sessions: any[] = [];  
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   
  selectedSession: any = null;
isEditMode: boolean = false;
  selectedCandidate: any = null;
  selectedInstructor: any = null;
  candidateSearchText: string = '';
  instructorSearchText: string = '';
  selectedFilterInstructor: number | null = null;
  showErrorMessage: boolean = false;

editFormData: any = {
  startTime: '',
  endTime: ''
};

  // Le formulaire de session (SANS candidate_name pour le backend)
  sessionForm: any = {
    startTime: '',
    endTime: '',
    typeSession: '',
    candidateId: null,
    instructorId: null,
    status: 'Planifiée'
  };

  jours: string[] = [];
  joursDates: Date[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  currentDate = new Date();

  constructor(
    private sessionService: SessionService,
    private planningService: PlanningService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit() {
    this.updateWeekDays();
    this.loadInitialData();
  }

  loadInitialData() {
    this.instructorService.getAll().subscribe(res => {
      this.allInstructors = Array.isArray(res) ? res : (res.records || []);
    });
    this.candidateService.getAllCandidates().subscribe(res => {
      this.allCandidates = Array.isArray(res) ? res : (res.records || []);
    });
  }

  // --- Chargement et Affichage des Sessions (Carrés Noirs) ---

  /**
   * Récupère les sessions depuis le backend
   */
  loadSessions() {
    if (!this.selectedFilterInstructor) return;
    
    // On filtre par moniteur pour ne voir que son planning
    this.sessionService.getAll(`?instructorId=${this.selectedFilterInstructor}`).subscribe(res => {
      this.sessions = Array.isArray(res) ? res : (res.records || []);
      console.log("Sessions chargées :", this.sessions);
    });
  }

  /**
   * Filtre les sessions pour un jour précis dans le HTML
   */
  getFilteredSessionsForDay(jourLabel: string) {
    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    return this.sessions.filter(s => {
      const sDate = new Date(s.startTime || s.start_time);
      return sDate.getFullYear() === dayDate.getFullYear() &&
             sDate.getMonth() === dayDate.getMonth() &&
             sDate.getDate() === dayDate.getDate();
    });
  }

  // --- Gestion des Réservations ---

  handleSlotClick(plan: any, jourLabel: string) {
    if (!this.selectedCandidate) {
      alert("Veuillez sélectionner un candidat d'abord.");
      return;
    }

    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    
    // Préparation du formulaire avec la bonne date
    this.sessionForm = {
      startTime: this.combineDateAndTime(dayDate, plan.startTime),
      endTime: this.combineDateAndTime(dayDate, plan.endTime),
      typeSession: plan.typeWork.toLowerCase(),
      candidateId: this.selectedCandidate.id,
      instructorId: this.selectedFilterInstructor,
      status: 'Planifiée'
    };

    const modalDiv = document.getElementById('reservationModal');
    if (modalDiv) {
      const modal = new bootstrap.Modal(modalDiv);
      modal.show();
    }
  }
saveSession() {
  const start = new Date(this.sessionForm.startTime);
  const end = new Date(this.sessionForm.endTime);
  
  // 1. Trouver le jour correspondant à la séance
  const jourSemaine = this.jours[start.getDay() === 0 ? 6 : start.getDay() - 1]; 
  
  // 2. Récupérer les créneaux (schedules) pour ce jour
  const daySchedules = this.getFilteredSchedulesForDay(jourSemaine);

  // 3. Vérifier si la séance rentre dans l'un des créneaux
  const isInsideSchedule = daySchedules.some(plan => {
    const planStart = new Date(plan.startTime || plan.start_time);
    const planEnd = new Date(plan.endTime || plan.end_time);
    
    // On compare uniquement les heures/minutes pour la validation
    const sTime = start.getHours() * 60 + start.getMinutes();
    const eTime = end.getHours() * 60 + end.getMinutes();
    const pSTime = planStart.getHours() * 60 + planStart.getMinutes();
    const pETime = planEnd.getHours() * 60 + planEnd.getMinutes();

    return sTime >= pSTime && eTime <= pETime;
  });

  if (!isInsideSchedule) {
    alert("Impossible d'ajouter la séance : elle doit être comprise dans un créneau libre (Vert, Jaune ou Bleu).");
    return; // On arrête la fonction ici
  }
  const payload = {
    startTime: this.sessionForm.startTime, // Format "2026-04-21T09:00"
    endTime: this.sessionForm.endTime,
    typeSession: this.sessionForm.typeSession.toLowerCase(),
    candidateId: Number(this.sessionForm.candidateId),
    instructorId: Number(this.sessionForm.instructorId),
    status: 'Planifiée'
  };

  this.sessionService.create(payload).subscribe({
    next: () => {
      this.loadSessions();
      // Fermer la modale ici...
    },
    error: (err) => alert(err.error?.message)
  });
} 

  /**
   * Combine Date et Heure sans décalage ISO
   */
  combineDateAndTime(date: Date, timeStr: string): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const time = timeStr.substring(0, 5); 
    return `${year}-${month}-${day}T${time}`;
  }

  // --- Helpers UI ---

  getEventStyles(s: any) {
    const start = new Date(s.startTime || s.start_time);
    const end = new Date(s.endTime || s.end_time);
    if (isNaN(start.getTime())) return { 'display': 'none' };

    const startHour = start.getHours() + (start.getMinutes() / 60);
    const endHour = end.getHours() + (end.getMinutes() / 60);
    
    return { 
      'top.px': (startHour - 7) * 60, 
      'height.px': (endHour - startHour) * 60 || 30, 
      'z-index': 100, 
      'left': '4%', 
      'width': '92%' 
    };
  }

  // --- Reste des méthodes (Selection, updateWeekDays, etc.) ---

  onCandidateSelect() {
    const candidate = this.allCandidates.find(c => this.getDisplayName(c).toLowerCase() === this.candidateSearchText.toLowerCase());
    if (candidate) {
      this.selectedCandidate = candidate;
      const instId = candidate.instructorId || (candidate.instructor && candidate.instructor.id);
      const instructor = this.allInstructors.find(m => m.id === instId);
      if (instructor) {
        this.selectedInstructor = instructor;
        this.instructorSearchText = this.getDisplayName(instructor);
        this.selectedFilterInstructor = instructor.id;
        this.loadInstructorData();
      }
    }
  }

  onInstructorSelect() {
    const instructor = this.allInstructors.find(m => this.getDisplayName(m).toLowerCase() === this.instructorSearchText.toLowerCase());
    if (instructor) {
      this.selectedInstructor = instructor;
      this.selectedFilterInstructor = instructor.id;
      this.loadInstructorData();
    }
  }

  loadInstructorData() {
    if (!this.selectedFilterInstructor) return;
    this.planningService.getByInstructor(this.selectedFilterInstructor).subscribe(res => {
      this.schedules = Array.isArray(res) ? res : (res.records || []);
      this.loadSessions();
    });
  }

  updateWeekDays() {
    const curr = new Date(this.currentDate);
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1);
    const startOfWeek = new Date(curr.setDate(first));
    this.jours = []; this.joursDates = [];
    const noms = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      this.jours.push(`${noms[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  getDisplayName(p: any) { return p ? `${p.firstName || ''} ${p.lastName || ''}`.trim() : ''; }
  getCandidateName(s: any) { return s.candidate ? this.getDisplayName(s.candidate) : 'Inconnu'; }
  getScheduleColorClass(t: string) {
    const type = (t || '').toLowerCase();
    if (type === 'code') return 'bg-primary';
    if (type === 'conduite') return 'bg-warning';
    return 'bg-success';
  }
  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }
  getFilteredSchedulesForDay(label: string) {
    const d = this.joursDates[this.jours.indexOf(label)];
    const idx = d.getDay() === 0 ? 1 : d.getDay() + 1;
    return this.schedules.filter(s => Number(s.scheduleDay) === idx);
  }
  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.updateWeekDays(); this.loadSessions(); }
  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.updateWeekDays(); this.loadSessions(); }
  onDateChange(e: any) { this.currentDate = new Date(e.target.value); this.updateWeekDays(); this.loadSessions(); }
  onSessionClick(s: any) { alert(`Séance : ${this.getCandidateName(s)}`); }
  
}