import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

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
  
  // Objets complets sélectionnés
  selectedCandidate: any = null;
  selectedInstructor: any = null;
  
  // Texte pour les inputs datalist (NgModel)
  candidateSearchText: string = '';
  instructorSearchText: string = '';
  
  // Identifiant pour les filtres API
  selectedFilterInstructor: number | null = null;

  // Configuration du Calendrier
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
    // Charger les moniteurs
    this.instructorService.getAll().subscribe(res => {
      this.allInstructors = Array.isArray(res) ? res : (res.records || []);
    });
    // Charger les candidats
    this.candidateService.getAllCandidates().subscribe(res => {
      this.allCandidates = Array.isArray(res) ? res : (res.records || []);
    });
  }

  // --- Logique de Sélection ---

  onCandidateSelect() {
    const candidate = this.allCandidates.find(c => 
      this.getDisplayName(c).toLowerCase() === this.candidateSearchText.toLowerCase()
    );

    if (candidate) {
      this.selectedCandidate = candidate;
      // Récupération automatique du moniteur lié au candidat
      const instId = candidate.instructorId || (candidate.instructor && candidate.instructor.id);
      
      const instructor = this.allInstructors.find(m => m.id === instId);
      if (instructor) {
        this.selectedInstructor = instructor;
        this.instructorSearchText = this.getDisplayName(instructor);
        this.selectedFilterInstructor = instructor.id;
        
        // Charger uniquement ce qui est nécessaire
        this.loadInstructorSchedule(instId);
        this.loadSessions();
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
      this.loadInstructorSchedule(instructor.id);
      this.loadSessions();
    }
  }

  // --- API & Données ---

  loadSessions() {
    if (!this.selectedFilterInstructor) {
      this.sessions = [];
      return;
    }

    // Requête filtrée : uniquement les sessions du moniteur sélectionné
    // Le join=candidate permet d'avoir les noms directement dans l'objet session
    const query = `?join=candidate&where[instructorId]=${this.selectedFilterInstructor}`;
    
    this.sessionService.getAll(query).subscribe(res => {
      this.sessions = Array.isArray(res) ? res : (res.records || []);
    });
  }

  loadInstructorSchedule(id: number) {
    this.planningService.getByInstructor(id).subscribe(res => {
      this.schedules = Array.isArray(res) ? res : (res.records || []);
    });
  }

  // --- Interaction Planning ---

  handleSlotClick(plan: any, jourLabel: string) {
    if (!this.selectedCandidate) {
      alert("Veuillez d'abord sélectionner un candidat à gauche.");
      return;
    }

    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    
    // Popup de confirmation personnalisée
    const confirmation = confirm(
      `Réserver une séance pour : ${this.getDisplayName(this.selectedCandidate)}\n` +
      `Type : ${plan.typeWork}\n` +
      `Horaire : ${plan.startTime} - ${plan.endTime}\n` +
      `Date : ${dayDate.toLocaleDateString('fr-FR')}`
    );

    if (confirmation) {
      this.createNewSession(plan, dayDate);
    }
  }

  createNewSession(plan: any, date: Date) {
    const start = new Date(date);
    start.setHours(parseInt(plan.startTime.split(':')[0]), parseInt(plan.startTime.split(':')[1]), 0);

    const end = new Date(date);
    end.setHours(parseInt(plan.endTime.split(':')[0]), parseInt(plan.endTime.split(':')[1]), 0);

    const payload = {
      candidate_id: this.selectedCandidate.id,
      instructor_id: this.selectedFilterInstructor,
      start_time: start.toISOString(),
      end_time: end.toISOString(),
      type_session: plan.typeWork,
      status: 'Planifiée'
    };

    this.sessionService.create(payload).subscribe(() => {
      this.loadSessions(); // Rechargement filtré
      alert("Séance enregistrée avec succès.");
    });
  }

  // --- Configuration Couleurs & Styles ---

  getScheduleColorClass(type: string) {
    const t = (type || '').toLowerCase();
    if (t === 'code') return 'bg-primary';     // Bleu
    if (t === 'conduite') return 'bg-warning';  // Jaune
    if (t === 'creneau') return 'bg-success';   // Vert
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
    return { 'top.px': top, 'height.px': height, 'z-index': 10 };
  }

  // --- Helpers Calendrier ---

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

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.updateWeekDays();
    this.loadSessions();
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.updateWeekDays();
    this.loadSessions();
  }

  onDateChange(event: any) {
    this.currentDate = new Date(event.target.value);
    this.updateWeekDays();
    this.loadSessions();
  }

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

  getDisplayName(p: any): string {
    if (!p) return '';
    return `${p.firstName || ''} ${p.lastName || ''}`.trim();
  }

  getCandidateName(session: any) {
    return session.candidate ? this.getDisplayName(session.candidate) : 'Inconnu';
  }
}