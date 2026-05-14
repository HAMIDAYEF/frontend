import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

// Pour éviter les erreurs avec Bootstrap JS
declare var bootstrap: any;

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {
  // Données
  schedules: any[] = []; 
  sessions: any[] = [];  
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   

  // Filtres et Recherche (Rétablis pour votre HTML)
  selectedCandidate: any = null;
  candidateSearchText: string = '';
  selectedFilterInstructor: number | null = null;
  
  // États
  selectedSession: any = null;
  isEditMode: boolean = false;
  isTimeValid: boolean = true; 

  // Formulaires
  editFormData: any = { startTime: '', endTime: '' };
  sessionForm: any = {
    startTime: '',
    endTime: '',
    typeSession: 'conduite',
    candidateId: null,
    instructorId: null,
    candidate_name: '', // Utilisé pour l'affichage dans la modale
    status: 'Planifiée'
  };

  // Configuration Calendrier
  jours: string[] = [];
  joursDates: Date[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  currentDate: Date = new Date();

  constructor(
    private sessionService: SessionService,
    private planningService: PlanningService,
    private instructorService: InstructorService,
    private candidateService: CandidateService
  ) {}

  ngOnInit(): void {
    this.updateWeekDays();
    this.loadInitialData();
  }

  // --- CHARGEMENT ---
  loadInitialData() {
    this.instructorService.getAll().subscribe(data => this.allInstructors = data);
    this.candidateService.getAllCandidates().subscribe(data => this.allCandidates = data);
    this.loadSchedules();
    this.loadSessions();
  }

  loadSchedules() {
    this.planningService.getAll().subscribe(data => {
      this.schedules = this.selectedFilterInstructor 
        ? data.filter((s: any) => s.instructorId === this.selectedFilterInstructor)
        : data;
    });
  }

  loadSessions() {
    this.sessionService.getAll().subscribe(data => {
      this.sessions = this.selectedFilterInstructor
        ? data.filter((s: any) => s.instructorId === this.selectedFilterInstructor)
        : data;
    });
  }

  // --- LOGIQUE DE RECHERCHE CANDIDAT ---
  get filteredCandidates() {
    if (!this.candidateSearchText) return [];
    return this.allCandidates.filter(c => 
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(this.candidateSearchText.toLowerCase())
    );
  }

  selectCandidate(candidate: any) {
    this.selectedCandidate = candidate;
    this.sessionForm.candidateId = candidate.id;
    this.sessionForm.candidate_name = `${candidate.firstName} ${candidate.lastName}`;
    this.candidateSearchText = ''; 
  }

  // --- LOGIQUE DU PLANNING ---
  getSessionsForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const d = this.joursDates[idx];
    if (!d || !this.sessions) return [];
    return this.sessions.filter((s: any) => {
      if (!s.startTime) return false;
      return new Date(s.startTime).toDateString() === d.toDateString();
    });
  }

  getFilteredSchedulesForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const d = this.joursDates[idx];
    if (!d) return [];
    const dayNum = d.getDay() === 0 ? 7 : d.getDay();
    return this.schedules.filter((s: any) => Number(s.scheduleDay) === dayNum);
  }

  // --- ACTIONS ---
  handleSlotClick(jourLabel: string, heure: number) {
    if (!this.selectedFilterInstructor) {
      alert("Veuillez sélectionner un moniteur.");
      return;
    }
    const idx = this.jours.indexOf(jourLabel);
    const date = new Date(this.joursDates[idx]);
    date.setHours(heure, 0, 0, 0);

    this.sessionForm.startTime = this.formatDateForInput(date);
    let end = new Date(date);
    end.setHours(heure + 1);
    this.sessionForm.endTime = this.formatDateForInput(end);
    this.sessionForm.instructorId = this.selectedFilterInstructor;
    
    this.checkValidation();
    const modal = new bootstrap.Modal(document.getElementById('reservationModal'));
    modal.show();
  }

  onSessionClick(session: any) {
    this.selectedSession = session;
    this.isEditMode = false;
    this.editFormData.startTime = this.formatDateForInput(new Date(session.startTime));
    this.editFormData.endTime = this.formatDateForInput(new Date(session.endTime));

    const modal = new bootstrap.Modal(document.getElementById('sessionDetailsModal'));
    modal.show();
  }

  checkValidation() {
    if (!this.sessionForm.startTime || !this.sessionForm.endTime) return;
    const start = new Date(this.sessionForm.startTime);
    const end = new Date(this.sessionForm.endTime);
    const dayIdx = start.getDay() === 0 ? 7 : start.getDay(); 
    
    const daySchedules = this.schedules.filter((s: any) => Number(s.scheduleDay) === dayIdx);

    this.isTimeValid = daySchedules.some((p: any) => {
      const [hS, mS] = p.startTime.split(':').map(Number);
      const [hE, mE] = p.endTime.split(':').map(Number);
      const pStart = new Date(start); pStart.setHours(hS, mS, 0);
      const pEnd = new Date(start); pEnd.setHours(hE, mE, 0);
      return start >= pStart && end <= pEnd;
    });
  }

  // --- STYLES ---
  getEventStyles(s: any) {
    if (!s.startTime || !s.endTime) return {};
    const start = new Date(s.startTime);
    const end = new Date(s.endTime);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getHours() * 60 + end.getMinutes()) - (start.getHours() * 60 + start.getMinutes());
    return {
      'top.px': top,
      'height.px': height,
      'background-color': '#e67e22',
      'position': 'absolute',
      'width': '100%',
      'z-index': '10',
      'color': 'white',
      'border-radius': '4px'
    };
  }

  getScheduleStyles(s: any) {
    if (!s.startTime || !s.endTime) return {};
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  // --- API ---
  saveSession() {
    this.sessionService.create(this.sessionForm).subscribe(() => {
      this.loadSessions();
      this.closeModal('reservationModal');
      this.selectedCandidate = null;
    });
  }

  updateSession() {
    const data = { ...this.selectedSession, ...this.editFormData };
    this.sessionService.update(this.selectedSession.id, data).subscribe(() => {
      this.loadSessions();
      this.closeModal('sessionDetailsModal');
    });
  }

  deleteSession() {
    if (confirm("Supprimer cette séance ?")) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => {
        this.loadSessions();
        this.closeModal('sessionDetailsModal');
      });
    }
  }

  // --- NAVIGATION SEMAINES ---
  updateWeekDays() {
    this.jours = [];
    this.joursDates = [];
    const noms = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    let tempDate = new Date(this.currentDate);
    let day = tempDate.getDay();
    let diff = tempDate.getDate() - day + (day === 0 ? -6 : 1);
    let monday = new Date(tempDate.setDate(diff));

    for (let i = 0; i < 7; i++) {
      let d = new Date(monday);
      d.setDate(monday.getDate() + i);
      this.jours.push(`${noms[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  formatDateForInput(d: Date): string {
    return d.toLocaleString('sv-SE').replace(' ', 'T').slice(0, 16);
  }

  closeModal(id: string) {
    const modalElem = document.getElementById(id);
    const instance = bootstrap.Modal.getInstance(modalElem);
    if (instance) instance.hide();
  }

  getCandidateName(s: any) {
    return s.candidate ? `${s.candidate.firstName} ${s.candidate.lastName}` : 'Inconnu';
  }

  getScheduleColorClass(t: string) {
    const type = (t || '').toLowerCase();
    if (type === 'code') return 'bg-primary';
    if (type === 'conduite') return 'bg-warning';
    return 'bg-success';
  }

  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.updateWeekDays(); this.loadSessions(); }
  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.updateWeekDays(); this.loadSessions(); }
  onDateChange(e: any) { this.currentDate = new Date(e.target.value); this.updateWeekDays(); this.loadSessions(); }
}