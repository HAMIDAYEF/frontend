import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

// Pour manipuler les modales Bootstrap 5
declare var bootstrap: any;

@Component({
  selector: 'app-planning',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning.component.html',
  styleUrls: ['./planning.component.scss']
})
export class PlanningComponent implements OnInit {
  // --- DONNÉES ---
  schedules: any[] = [];      // Créneaux de travail (zones colorées)
  sessions: any[] = [];       // Séances réservées (boîtes sombres/oranges)
  allInstructors: any[] = []; // Liste pour le select moniteur
  allCandidates: any[] = [];  // Liste pour la recherche candidat

  // --- ÉTATS DE SÉLECTION (Colonne de gauche) ---
  selectedInstructorId: number | null = null; // Moniteur dont on voit le planning
  selectedCandidate: any = null;              // Candidat sélectionné pour réserver
  candidateSearchText: string = '';           // Texte de recherche candidat

  // --- ÉTATS MODALES ET VALIDATION ---
  selectedSession: any = null; 
  isEditMode: boolean = false;
  isTimeValid: boolean = true; 

  // --- FORMULAIRES ---
  sessionForm: any = {
    startTime: '',
    endTime: '',
    typeSession: 'conduite',
    candidateId: null,
    instructorId: null,
    candidate_name: '', 
    status: 'Planifiée'
  };

  editFormData: any = { startTime: '', endTime: '' };

  // --- CONFIGURATION CALENDRIER ---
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

  // --- CHARGEMENT DES DONNÉES ---
  loadInitialData() {
    // 1. Charger les moniteurs et sélectionner le premier par défaut
    this.instructorService.getAll().subscribe(data => {
      this.allInstructors = data;
      if (data.length > 0) {
        this.selectedInstructorId = data[0].id;
        this.loadPlanningData();
      }
    });

    // 2. Charger les candidats pour la recherche
    this.candidateService.getAllCandidates().subscribe(data => {
      this.allCandidates = data;
    });
  }

  // Fonction appelée au changement de moniteur (via le select HTML)
  loadPlanningData() {
    if (!this.selectedInstructorId) return;

    // Charger les créneaux (zones de travail)
    this.planningService.getAll().subscribe(data => {
      this.schedules = data.filter((s: any) => s.instructorId === this.selectedInstructorId);
    });

    // Charger les sessions (réservations)
    this.sessionService.getAll().subscribe(data => {
      this.sessions = data.filter((s: any) => s.instructorId === this.selectedInstructorId);
    });
  }

  // --- RECHERCHE CANDIDAT ---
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
    if (!this.selectedInstructorId) {
      alert("Veuillez sélectionner un moniteur actif.");
      return;
    }
    if (!this.selectedCandidate) {
      alert("Veuillez d'abord sélectionner un candidat à gauche.");
      return;
    }

    const idx = this.jours.indexOf(jourLabel);
    const date = new Date(this.joursDates[idx]);
    date.setHours(heure, 0, 0, 0);

    this.sessionForm.startTime = this.formatDateForInput(date);
    let end = new Date(date);
    end.setHours(heure + 1);
    this.sessionForm.endTime = this.formatDateForInput(end);
    this.sessionForm.instructorId = this.selectedInstructorId;
    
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

  // --- STYLES CSS ---
  getEventStyles(s: any) {
    const start = new Date(s.startTime);
    const end = new Date(s.endTime);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getHours() * 60 + end.getMinutes()) - (start.getHours() * 60 + start.getMinutes());
    return {
      'top.px': top,
      'height.px': height,
      'background-color': '#2c3e50',
      'position': 'absolute',
      'width': '100%',
      'z-index': '10',
      'color': 'white',
      'border-radius': '4px',
      'padding': '4px'
    };
  }

  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  // --- API ---
  saveSession() {
    this.sessionService.create(this.sessionForm).subscribe(() => {
      this.loadPlanningData();
      this.closeModal('reservationModal');
    });
  }

  updateSession() {
    const data = { ...this.selectedSession, ...this.editFormData };
    this.sessionService.update(this.selectedSession.id, data).subscribe(() => {
      this.loadPlanningData();
      this.closeModal('sessionDetailsModal');
    });
  }

  deleteSession() {
    if (confirm("Supprimer cette séance ?")) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => {
        this.loadPlanningData();
        this.closeModal('sessionDetailsModal');
      });
    }
  }

  // --- NAVIGATION CALENDRIER ---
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

  prevWeek() { this.currentDate.setDate(this.currentDate.getDate() - 7); this.updateWeekDays(); this.loadPlanningData(); }
  nextWeek() { this.currentDate.setDate(this.currentDate.getDate() + 7); this.updateWeekDays(); this.loadPlanningData(); }
  onDateChange(e: any) { this.currentDate = new Date(e.target.value); this.updateWeekDays(); this.loadPlanningData(); }
}