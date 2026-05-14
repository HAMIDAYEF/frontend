import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

// Déclaration pour Bootstrap (permet d'utiliser les modales via JS)
declare var bootstrap: any;

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {
  // Données de base
  schedules: any[] = []; 
  sessions: any[] = [];  
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   
  
  // Objets de sélection
  selectedCandidate: any = null;
  selectedInstructor: any = null;
  candidateSearchText: string = '';
  instructorSearchText: string = '';
  selectedFilterInstructor: number | null = null;

  // Objet pour la modale de création de session
  sessionForm: any = {
    start_time: '',
    end_time: '',
    type_session: '',
    candidate_id: null,
    instructor_id: null
  };

  // Configuration Calendrier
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

  // --- Gestion des Sélections ---

  onCandidateSelect() {
    const candidate = this.allCandidates.find(c => 
      this.getDisplayName(c).toLowerCase() === this.candidateSearchText.toLowerCase()
    );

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
    const instructor = this.allInstructors.find(m => 
      this.getDisplayName(m).toLowerCase() === this.instructorSearchText.toLowerCase()
    );

    if (instructor) {
      this.selectedInstructor = instructor;
      this.selectedFilterInstructor = instructor.id;
      this.loadInstructorData();
    }
  }

  // --- Chargement des Données liées au Planning ---

  loadInstructorData() {
    if (!this.selectedFilterInstructor) return;

    // 1. D'abord on charge le planning (les créneaux de travail)
    this.planningService.getByInstructor(this.selectedFilterInstructor).subscribe(res => {
      this.schedules = Array.isArray(res) ? res : (res.records || []);
      
      // 2. Ensuite on charge les sessions pour filtrer uniquement celles qui appartiennent au planning
      this.loadSessions();
    });
  }

  loadSessions() {
    if (!this.selectedFilterInstructor) return;

    // On récupère les sessions du moniteur (le backend inclut déjà le candidat)
    this.sessionService.getAll(`?where[instructorId]=${this.selectedFilterInstructor}`).subscribe(res => {
      const rawSessions = Array.isArray(res) ? res : (res.records || []);
      
      // Filtrage : On ne garde que les sessions dont l'heure appartient à un créneau (schedule) du moniteur
      this.sessions = rawSessions.filter(session => {
        return this.schedules.some(plan => this.isSessionInPlanning(session, plan));
      });
    });
  }

  private isSessionInPlanning(session: any, plan: any): boolean {
    const sDate = new Date(session.start_time);
    // On convertit le jour de la session pour correspondre au format du planning (Dimanche=1, Lundi=2...)
    const dayIndex = sDate.getDay() === 0 ? 1 : sDate.getDay() + 1;
    if (dayIndex !== Number(plan.scheduleDay)) return false;

    // Comparaison des minutes totales depuis minuit
    const sTime = sDate.getHours() * 60 + sDate.getMinutes();
    const [pStartH, pStartM] = plan.startTime.split(':').map(Number);
    const [pEndH, pEndM] = plan.endTime.split(':').map(Number);
    
    return sTime >= (pStartH * 60 + pStartM) && sTime < (pEndH * 60 + pEndM);
  }

  // --- Interaction Popup / Modale ---

  handleSlotClick(plan: any, jourLabel: string) {
    if (!this.selectedCandidate) {
      alert("Veuillez d'abord sélectionner un candidat.");
      return;
    }

    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    
    // Initialisation du formulaire de la modale avec les valeurs par défaut du créneau
    this.sessionForm = {
      start_time: this.combineDateAndTime(dayDate, plan.startTime),
      end_time: this.combineDateAndTime(dayDate, plan.endTime),
      type_session: plan.typeWork,
      candidate_id: this.selectedCandidate.id,
      instructor_id: this.selectedFilterInstructor,
      status: 'Planifiée'
    };

    // Ouverture de la modale Bootstrap
    const modalDiv = document.getElementById('reservationModal');
    if (modalDiv) {
      const modal = new bootstrap.Modal(modalDiv);
      modal.show();
    }
  }

  saveSession() {
    // Conversion des dates ISO en format string compatible backend si nécessaire
    const payload = { ...this.sessionForm };
    
    this.sessionService.create(payload).subscribe({
      next: () => {
        this.loadSessions();
        alert("Séance ajoutée avec succès.");
      },
      error: (err) => alert("Erreur lors de l'enregistrement.")
    });
  }

  // --- Helpers Calendrier & Styles ---

  updateWeekDays() {
    const curr = new Date(this.currentDate);
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1);
    const startOfWeek = new Date(curr.setDate(first));

    this.jours = [];
    this.joursDates = [];
    const noms = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      this.jours.push(`${noms[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  combineDateAndTime(date: Date, time: string): string {
    const d = new Date(date);
    const [h, m] = time.split(':');
    d.setHours(+h, +m, 0);
    // Format compatible datetime-local (YYYY-MM-DDThh:mm)
    return d.toISOString().substring(0, 16);
  }

  getScheduleColorClass(type: string) {
    const t = (type || '').toLowerCase();
    if (t === 'code') return 'bg-primary'; // Bleu
    if (t === 'conduite') return 'bg-warning'; // Jaune
    if (t === 'creneau') return 'bg-success'; // Vert
    return 'bg-secondary';
  }

  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  getEventStyles(s: any) {
    const start = new Date(s.start_time);
    const end = new Date(s.end_time);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getTime() - start.getTime()) / (1000 * 60);
    return { 'top.px': top, 'height.px': height };
  }

  getDisplayName(p: any): string {
    if (!p) return '';
    return `${p.firstName || ''} ${p.lastName || ''}`.trim();
  }

  getCandidateName(session: any) {
    return session.candidate ? this.getDisplayName(session.candidate) : 'Inconnu';
  }

  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.updateWeekDays(); this.loadSessions(); }
  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.updateWeekDays(); this.loadSessions(); }
  onDateChange(event: any) { this.currentDate = new Date(event.target.value); this.updateWeekDays(); this.loadSessions(); }

  getFilteredSchedulesForDay(jourLabel: string) {
    const dateObj = this.joursDates[this.jours.indexOf(jourLabel)];
    const dayIndex = dateObj.getDay() === 0 ? 1 : dateObj.getDay() + 1; 
    return this.schedules.filter(s => Number(s.scheduleDay) === dayIndex);
  }

  getFilteredSessionsForDay(jourLabel: string) {
    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    return this.sessions.filter(s => {
      const sDate = new Date(s.start_time);
      return sDate.toDateString() === dayDate.toDateString();
    });
  }
}