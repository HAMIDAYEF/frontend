import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

// Déclaration pour Bootstrap afin d'interagir avec la modale via JavaScript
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
    startTime: '',
    endTime: '',
    typeSession: '',
    candidateId: null,
    instructorId: null,
    candidate_name: ''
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

    this.planningService.getByInstructor(this.selectedFilterInstructor).subscribe(res => {
      this.schedules = Array.isArray(res) ? res : (res.records || []);
      this.loadSessions();
    });
  }

  loadSessions() {
    if (!this.selectedFilterInstructor) return;

    const query = `?instructorId=${this.selectedFilterInstructor}`;
    
    this.sessionService.getAll(query).subscribe(res => {
      // On accepte directement les données du backend Prisma
      this.sessions = Array.isArray(res) ? res : (res.records || []);
      console.log("Sessions chargées :", this.sessions);
    });
  }

  // --- Interaction Popup / Modale de Réservation ---

  handleSlotClick(plan: any, jourLabel: string) {
    if (!this.selectedCandidate) {
      alert("Veuillez d'abord sélectionner un candidat.");
      return;
    }

    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    
    // Pré-remplissage du formulaire avec les infos du créneau cliqué
    this.sessionForm = {
      startTime: this.combineDateAndTime(dayDate, plan.startTime),
      endTime: this.combineDateAndTime(dayDate, plan.endTime),
      typeSession: plan.typeWork.toLowerCase(),
      candidateId: this.selectedCandidate.id,
      instructorId: this.selectedFilterInstructor,
      candidate_name: this.getDisplayName(this.selectedCandidate),
      status: 'Planifiée'
    };

    const modalDiv = document.getElementById('reservationModal');
    if (modalDiv) {
      const modal = new bootstrap.Modal(modalDiv);
      modal.show();
    }
  }

  onSessionClick(session: any) {
    const candidate = this.getCandidateName(session);
    const type = session.typeSession || session.type_session || 'Séance';
    alert(`Détails de la séance :\nCandidat : ${candidate}\nType : ${type}`);
  }

  saveSession() {
    if (!this.sessionForm.candidateId || !this.sessionForm.instructorId) return;

    this.sessionService.create(this.sessionForm).subscribe({
      next: () => {
        this.loadSessions();
        const modalElement = document.getElementById('reservationModal');
        if (modalElement) {
            const modalInstance = bootstrap.Modal.getInstance(modalElement);
            if (modalInstance) modalInstance.hide();
        }
      },
      error: (err) => {
        console.error("Erreur d'enregistrement", err);
        alert("Impossible de créer la séance : " + (err.error?.message || "Erreur serveur"));
      }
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

  /**
   * Combine date et heure sans décalage UTC indésirable
   */
  combineDateAndTime(date: Date, time: string): string {
    const d = new Date(date);
    const [h, m] = time.split(':').map(Number);
    d.setHours(h, m, 0, 0); 
    
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  getScheduleColorClass(type: string) {
    const t = (type || '').toLowerCase();
    if (t === 'code') return 'bg-primary'; 
    if (t === 'conduite') return 'bg-warning'; 
    if (t === 'creneau') return 'bg-success'; 
    return 'bg-secondary';
  }

  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  /**
   * Calcul de la position avec correction du décalage horaire
   */
  getEventStyles(s: any) {
    const start = new Date(s.startTime || s.start_time);
    const end = new Date(s.endTime || s.end_time);
    
    if (isNaN(start.getTime())) return { 'display': 'none' };

    // Utilisation des méthodes locales (getHours) pour compenser le format UTC du backend
    const startHour = start.getHours() + (start.getMinutes() / 60);
    const endHour = end.getHours() + (end.getMinutes() / 60);
    
    const top = (startHour - 7) * 60;
    let height = (endHour - startHour) * 60;
    
    if (height <= 0) height = 30; // Hauteur minimale de sécurité

    return { 
      'top.px': top, 
      'height.px': height, 
      'z-index': 100,
      'left': '5%',
      'width': '90%'
    };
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
      const sDate = new Date(s.startTime || s.start_time);
      return sDate.getFullYear() === dayDate.getFullYear() &&
             sDate.getMonth() === dayDate.getMonth() &&
             sDate.getDate() === dayDate.getDate();
    });
  }
}