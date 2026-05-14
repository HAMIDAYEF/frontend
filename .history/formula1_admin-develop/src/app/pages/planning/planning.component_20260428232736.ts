import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../services/session.service';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';
import { CandidateService } from '../../services/candidate.service';

// Pour manipuler les modales Bootstrap 5 via JS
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
  schedules: any[] = [];      // Créneaux de travail du moniteur (zones colorées)
  sessions: any[] = [];       // Séances réservées (boîtes sombres)
  allInstructors: any[] = []; 
  allCandidates: any[] = [];   

  // --- FILTRES ET RECHERCHE (utilisés par ngModel et datalists) ---
  instructorSearchText: string = '';
  candidateSearchText: string = '';
  selectedFilterInstructor: number | null = null;
  selectedCandidate: any = null;

  // --- CONFIGURATION CALENDRIER ---
  jours: string[] = [];
  joursDates: Date[] = [];
  heures: number[] = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  currentDate: Date = new Date();

  // --- ÉTATS MODALES & FORMULAIRES ---
  selectedSession: any = null;
  isEditMode: boolean = false;
  isTimeValid: boolean = true; 

  sessionForm: any = {
    startTime: '',
    endTime: '',
    typeSession: 'conduite',
    candidateId: null,
    instructorId: null,
    candidate_name: '', 
    status: 'Planifiée'
  };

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
    this.instructorService.getAll().subscribe(data => this.allInstructors = data);
    this.candidateService.getAllCandidates().subscribe(data => this.allCandidates = data);
  }

  loadPlanningData() {
    if (!this.selectedFilterInstructor) return;
    
    // Récupère le planning de travail (zones de disponibilité)
    this.planningService.getAll().subscribe(data => {
      this.schedules = data.filter((s: any) => s.instructorId === Number(this.selectedFilterInstructor));
    });

    // Récupère les séances déjà réservées
    this.sessionService.getAll().subscribe(data => {
      this.sessions = data.filter((s: any) => s.instructorId === Number(this.selectedFilterInstructor));
    });
  }

  // --- ACTIONS DE RECHERCHE ---
  onInstructorSelect() {
    const found = this.allInstructors.find(m => 
      this.getDisplayName(m).toLowerCase() === this.instructorSearchText.toLowerCase()
    );
    if (found) {
      this.selectedFilterInstructor = found.id;
      this.loadPlanningData();
    }
  }

  onCandidateSelect() {
    const found = this.allCandidates.find(c => 
      this.getDisplayName(c).toLowerCase() === this.candidateSearchText.toLowerCase()
    );
    if (found) {
      this.selectedCandidate = found;
      this.sessionForm.candidateId = found.id;
      this.sessionForm.candidate_name = this.getDisplayName(found);
      
      // Auto-sélection du moniteur si le candidat en a un
      if (found.instructorId) {
        this.selectedFilterInstructor = found.instructorId;
        const inst = this.allInstructors.find(i => i.id === found.instructorId);
        if (inst) this.instructorSearchText = this.getDisplayName(inst);
        this.loadPlanningData();
      }
    }
  }

  getDisplayName(item: any): string {
    return item ? `${item.firstName} ${item.lastName}` : '';
  }

  // --- NAVIGATION CALENDRIER ---
  updateWeekDays() {
    this.jours = [];
    this.joursDates = [];
    const noms = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    let tempDate = new Date(this.currentDate);
    let diff = tempDate.getDate() - tempDate.getDay() + (tempDate.getDay() === 0 ? -6 : 1);
    let monday = new Date(tempDate.setDate(diff));

    for (let i = 0; i < 7; i++) {
      let d = new Date(monday);
      d.setDate(monday.getDate() + i);
      this.jours.push(`${noms[d.getDay()]} ${d.getDate()}`);
      this.joursDates.push(d);
    }
  }

  prevWeek() {
    this.currentDate.setDate(this.currentDate.getDate() - 7);
    this.updateWeekDays();
    this.loadPlanningData();
  }

  nextWeek() {
    this.currentDate.setDate(this.currentDate.getDate() + 7);
    this.updateWeekDays();
    this.loadPlanningData();
  }

  onDateChange(event: any) {
    this.currentDate = new Date(event.target.value);
    this.updateWeekDays();
    this.loadPlanningData();
  }

  // --- FILTRAGE POUR L'AFFICHAGE HTML ---
  getFilteredSessionsForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const dateCible = this.joursDates[idx];
    if (!dateCible || !this.sessions) return [];
    return this.sessions.filter(s => new Date(s.startTime).toDateString() === dateCible.toDateString());
  }

  getFilteredSchedulesForDay(jourLabel: string): any[] {
    const idx = this.jours.indexOf(jourLabel);
    const d = this.joursDates[idx];
    if (!d) return [];
    const dayNum = d.getDay() === 0 ? 7 : d.getDay(); // 1-7 (Lundi-Dimanche)
    return this.schedules.filter(s => Number(s.scheduleDay) === dayNum);
  }

  // --- CLICS ET MODALES ---
  handleSlotClick(jourLabel: string, heure: number) {
    if (!this.selectedFilterInstructor || !this.selectedCandidate) {
      alert("Sélectionnez d'abord un moniteur et un candidat.");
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
    
    const modal = new bootstrap.Modal(document.getElementById('reservationModal'));
    modal.show();
  }

  onSessionClick(session: any) {
    this.selectedSession = { ...session };
    this.isEditMode = false;
    const modal = new bootstrap.Modal(document.getElementById('sessionDetailsModal'));
    modal.show();
  }

  // --- ACTIONS CRUD ---
  saveSession() {
    this.sessionService.create(this.sessionForm).subscribe(() => {
      this.loadPlanningData();
      bootstrap.Modal.getInstance(document.getElementById('reservationModal')).hide();
    });
  }

  updateSession() {
    this.sessionService.update(this.selectedSession.id, this.selectedSession).subscribe(() => {
      this.loadPlanningData();
      bootstrap.Modal.getInstance(document.getElementById('sessionDetailsModal')).hide();
    });
  }

  deleteSession() {
    if (confirm("Supprimer cette séance ?")) {
      this.sessionService.delete(this.selectedSession.id).subscribe(() => {
        this.loadPlanningData();
        bootstrap.Modal.getInstance(document.getElementById('sessionDetailsModal')).hide();
      });
    }
  }

  // --- HELPERS STYLES ---
  getScheduleStyles(s: any) {
    const start = s.startTime.split(':');
    const end = s.endTime.split(':');
    const top = (parseInt(start[0]) - 7) * 60 + parseInt(start[1]);
    const height = (parseInt(end[0]) * 60 + parseInt(end[1])) - (parseInt(start[0]) * 60 + parseInt(start[1]));
    return { 'top.px': top, 'height.px': height };
  }

  getEventStyles(s: any) {
    const start = new Date(s.startTime);
    const end = new Date(s.endTime);
    const top = (start.getHours() - 7) * 60 + start.getMinutes();
    const height = (end.getHours() * 60 + end.getMinutes()) - (start.getHours() * 60 + start.getMinutes());
    return { 'top.px': top, 'height.px': height, 'position': 'absolute', 'width': '100%', 'z-index': '10' };
  }

  getScheduleColorClass(t: string) {
    const type = (t || '').toLowerCase();
    if (type === 'code') return 'bg-primary';
    if (type === 'conduite') return 'bg-warning';
    return 'bg-success';
  }

  getCandidateName(s: any) {
    return s.candidate ? `${s.candidate.firstName} ${s.candidate.lastName}` : 'Inconnu';
  }

  formatDateForInput(d: Date): string {
    return d.toLocaleString('sv-SE').replace(' ', 'T').slice(0, 16);
  }

  checkValidation() { this.isTimeValid = true; }
}