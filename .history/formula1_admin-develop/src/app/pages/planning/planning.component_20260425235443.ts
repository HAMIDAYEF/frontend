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
  
  // Sélections pour la recherche et le filtrage
  selectedFilterInstructor: number | null = null;
  selectedCandidateName: string = '';
  selectedInstructorName: string = '';
  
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
    // Chargement des listes complètes pour les datalists
    this.instructorService.getAll().subscribe(res => {
      this.allInstructors = Array.isArray(res) ? res : (res.records || []);
    });
    this.candidateService.getAllCandidates().subscribe(res => {
      this.allCandidates = Array.isArray(res) ? res : (res.records || []);
    });
    
    // Chargement initial des séances
    this.loadSessions();
  }

  // --- Logique de Sélection Intelligente (Candidat -> Moniteur) ---

  onCandidateSelect() {
    // Trouver le candidat correspondant au nom saisi
    const candidate = this.allCandidates.find(c => this.getDisplayName(c) === this.selectedCandidateName);
    
    if (candidate) {
      // Extraction automatique de l'ID du moniteur assigné
      const instId = candidate.instructorId || (candidate.instructor && candidate.instructor.id);
      this.selectedFilterInstructor = instId;
      
      // Mise à jour du nom du moniteur affiché dans l'input
      const instObj = this.allInstructors.find(m => m.id === instId);
      this.selectedInstructorName = instObj ? this.getDisplayName(instObj) : '';
      
      // Chargement du planning et des séances filtrés pour ce moniteur
      this.loadInstructorSchedule(instId);
      this.loadSessions();
    }
  }

  onInstructorSelect() {
    // Si l'utilisateur change manuellement le moniteur
    const instructor = this.allInstructors.find(m => this.getDisplayName(m) === this.selectedInstructorName);
    if (instructor) {
      this.selectedFilterInstructor = instructor.id;
      this.loadInstructorSchedule(instructor.id);
      this.loadSessions();
    }
  }

  // --- Gestion du Planning de base & Nouvelles Couleurs ---

  getScheduleColorClass(type: string) {
    const t = (type || '').toLowerCase();
    // Codes couleurs demandés
    if (t === 'code') return 'bg-primary';     // Bleu
    if (t === 'conduite') return 'bg-warning';  // Jaune
    if (t === 'creneau') return 'bg-success';   // Vert
    return 'bg-secondary';
  }

  // --- Actions & Helpers ---

  updateWeekDays() {
    const curr = new Date(this.currentDate);
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1); // Lundi
    const startOfWeek = new Date(curr.setDate(first));

    this.jours = [];
    this.joursDates = [];
    const joursNom = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      // Format fr-FR : lundi 18, mardi 19...
      this.jours.push(`${joursNom[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.updateWeekDays();
    this.loadAllDataFiltered();
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.updateWeekDays();
    this.loadAllDataFiltered();
  }

  onDateChange(event: any) {
    this.currentDate = new Date(event.target.value);
    this.updateWeekDays();
    this.loadAllDataFiltered();
  }

  // --- Filtrage & Affichage Grille ---

  getFilteredSchedulesForDay(jourLabel: string) {
    const dateObj = this.joursDates[this.jours.indexOf(jourLabel)];
    // Index DB : Dimanche=1, Lundi=2... (ajuster selon votre BD)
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

  // --- Styles ---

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

  // --- Services & Utilitaires ---

  getDisplayName(person: any): string {
    if (!person) return '';
    return `${person.firstName || ''} ${person.lastName || ''}`.trim();
  }

  getCandidateName(session: any) {
    return session.candidate ? this.getDisplayName(session.candidate) : 'Candidat inconnu';
  }

  private loadAllDataFiltered() {
    this.loadSessions();
    if (this.selectedFilterInstructor) this.loadInstructorSchedule(this.selectedFilterInstructor);
  }

  loadSessions() {
    let query = '?join=candidate';
    if (this.selectedFilterInstructor) query += `&where[instructorId]=${this.selectedFilterInstructor}`;
    this.sessionService.getAll(query).subscribe(res => {
      this.sessions = Array.isArray(res) ? res : (res.records || []);
    });
  }

  loadInstructorSchedule(id: number) {
    this.planningService.getByInstructor(id).subscribe(res => {
      this.schedules = Array.isArray(res) ? res : (res.records || []);
    });
  }
}