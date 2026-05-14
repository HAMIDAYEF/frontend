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
  // Données
  schedules: any[] = []; // Planning de base des moniteurs
  sessions: any[] = [];  // Séances réelles planifiées
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   
  
  // Sélections et Filtres
  selectedFilterInstructor: number | null = null;
  selectedCandidateName: string = '';
  selectedInstructorName: string = '';
  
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
    // Charger tous les candidats et moniteurs pour les datalists
    this.instructorService.getAll().subscribe(res => this.allInstructors = res);
    this.candidateService.getAllCandidates().subscribe(res => this.allCandidates = res);
    this.loadAllData();
  }

  loadAllData() {
    this.loadSessions();
    if (this.selectedFilterInstructor) {
      this.loadInstructorSchedule(this.selectedFilterInstructor);
    } else {
      this.schedules = [];
    }
  }

  // --- Logique de Sélection Intelligente ---

  onCandidateSelect() {
    const candidate = this.allCandidates.find(c => this.getDisplayName(c) === this.selectedCandidateName);
    if (candidate) {
      // Extraction du moniteur lié au candidat
      const instId = candidate.instructorId || (candidate.instructor && candidate.instructor.id);
      this.selectedFilterInstructor = instId;
      
      const instObj = this.allInstructors.find(m => m.id === instId);
      this.selectedInstructorName = instObj ? this.getDisplayName(instObj) : '';
      
      this.loadAllData();
    }
  }

  onInstructorSelect() {
    const instructor = this.allInstructors.find(m => this.getDisplayName(m) === this.selectedInstructorName);
    if (instructor) {
      this.selectedFilterInstructor = instructor.id;
      this.loadAllData();
    }
  }

  // --- Gestion du Planning de base (Couleurs) ---

  getScheduleColorClass(type: string) {
    const t = (type || '').toLowerCase();
    switch(t) {
      case 'code': return 'bg-success';     // Vert
      case 'conduite': return 'bg-primary';  // Bleu
      case 'creneau': return 'bg-warning';   // Jaune
      default: return 'bg-secondary';
    }
  }

  handleSlotClick(plan: any, jourLabel: string) {
    if (plan.typeWork === 'conduite') {
      if (!this.selectedCandidateName) {
        alert("Veuillez d'abord sélectionner un candidat pour ajouter une séance.");
        return;
      }

      const confirmMsg = `Êtes-vous sûr d'ajouter la séance de ${plan.startTime} à ${plan.endTime} pour le candidat ${this.selectedCandidateName} ?`;
      if (confirm(confirmMsg)) {
        this.createNewSessionFromSlot(plan, jourLabel);
      }
    }
  }

  createNewSessionFromSlot(plan: any, jourLabel: string) {
    // Trouver la date correspondante au label du jour
    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    const candidate = this.allCandidates.find(c => this.getDisplayName(c) === this.selectedCandidateName);

    const newSession = {
      candidateId: candidate.id,
      instructorId: this.selectedFilterInstructor,
      type_session: plan.typeWork,
      // On combine la date du jour avec l'heure du slot
      start_time: new Date(dayDate.setHours(parseInt(plan.startTime.split(':')[0]), parseInt(plan.startTime.split(':')[1]))),
      end_time: new Date(dayDate.setHours(parseInt(plan.endTime.split(':')[0]), parseInt(plan.endTime.split(':')[1])))
    };

    this.sessionService.create(newSession).subscribe(() => {
      this.loadSessions();
      alert("Séance ajoutée avec succès !");
    });
  }

  // --- Navigation Semaine ---

  updateWeekDays() {
    const startOfWeek = new Date(this.currentDate);
    const day = startOfWeek.getDay(); 
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1); 
    startOfWeek.setDate(diff);

    this.jours = [];
    this.joursDates = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      this.jours.push(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }));
      this.joursDates.push(d);
    }
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.updateWeekDays();
    this.loadAllData();
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.updateWeekDays();
    this.loadAllData();
  }

  onDateChange(event: any) {
    this.currentDate = new Date(event.target.value);
    this.updateWeekDays();
    this.loadAllData();
  }

  // --- Helpers Affichage & Filtrage ---

  getFilteredSchedulesForDay(jourLabel: string) {
    const dayIndex = this.jours.indexOf(jourLabel) + 1; // 1 pour Dimanche ou Lundi selon ta config
    return this.schedules.filter(s => Number(s.scheduleDay) === dayIndex);
  }

  getFilteredSessionsForDay(jourLabel: string) {
    const dayDate = this.joursDates[this.jours.indexOf(jourLabel)];
    return this.sessions.filter(s => {
      const sDate = new Date(s.start_time);
      return sDate.toDateString() === dayDate.toDateString();
    });
  }

  getScheduleStyles(s: any) {
    const startH = parseInt(s.startTime.split(':')[0]);
    const startM = parseInt(s.startTime.split(':')[1]);
    const endH = parseInt(s.endTime.split(':')[0]);
    const endM = parseInt(s.endTime.split(':')[1]);

    const top = (startH - 7) * 60 + startM;
    const height = (endH * 60 + endM) - (startH * 60 + startM);

    return { 'top.px': top, 'height.px': Math.max(height, 30) };
  }

  getEventStyles(s: any) {
    const start = new Date(s.start_time);
    const end = new Date(s.end_time);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getTime() - start.getTime()) / (1000 * 60);
    return { 'top.px': top, 'height.px': height };
  }

  getDisplayName(obj: any) {
    return `${obj.firstName || ''} ${obj.lastName || ''}`.trim();
  }

  getCandidateName(session: any) {
    return session.candidate ? this.getDisplayName(session.candidate) : 'Candidat inconnu';
  }

  loadSessions() {
    this.sessionService.getAll().subscribe(res => this.sessions = res);
  }

  loadInstructorSchedule(id: number) {
    this.planningService.getByInstructor(id).subscribe(res => this.schedules = res);
  }
}