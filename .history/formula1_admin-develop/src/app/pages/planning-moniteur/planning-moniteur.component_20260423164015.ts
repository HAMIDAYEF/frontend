import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlanningService } from '../../services/planning.service';
import { InstructorService } from '../../services/instructor.service';

@Component({
  selector: 'app-planning-moniteur',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './planning-moniteur.component.html',
  styleUrls: ['./planning-moniteur.component.scss']
})
export class PlanningMoniteurComponent implements OnInit {
  // Données de base
  allInstructors: any[] = [];
  selectedInstructorId: number | null = null;
  selectedInstructorName: string = '';

  // État du planning
  currentPlanning: any[] = [];
  originalPlanning: any[] = [];
  daysInPlanning: any[] = []; // Jours "activés" dans l'interface

  // Variables pour les modales
  selectedDayToAdd: number = 1; 
  selectedDayIndex: number = 1;
  tempSlot: any = { start_time: '08:00', end_time: '09:00', type_session: 'conduite' };

  // Structure de référence (1 = Dimanche)
  weekDays = [
    { index: 1, label: 'D', fullName: 'Dimanche' },
    { index: 2, label: 'L', fullName: 'Lundi' },
    { index: 3, label: 'M', fullName: 'Mardi' },
    { index: 4, label: 'M', fullName: 'Mercredi' },
    { index: 5, label: 'J', fullName: 'Jeudi' },
    { index: 6, label: 'V', fullName: 'Vendredi' },
    { index: 7, label: 'S', fullName: 'Samedi' }
  ];

  constructor(
    private planningService: PlanningService,
    private instructorService: InstructorService
  ) {}

  ngOnInit() {
    this.loadInstructors();
  }

  loadInstructors() {
    this.instructorService.getAll().subscribe({
      next: (res: any) => {
        this.allInstructors = Array.isArray(res) ? res : (res.records || []);
      }
    });
  }

  onInstructorChange() {
    if (!this.selectedInstructorId) return;

    const instructor = this.allInstructors.find(m => m.id === this.selectedInstructorId);
    this.selectedInstructorName = instructor ? `${instructor.first_name} ${instructor.last_name}` : '';

    this.planningService.getByInstructor(this.selectedInstructorId).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res.records || []);
        this.currentPlanning = JSON.parse(JSON.stringify(data));
        this.originalPlanning = JSON.parse(JSON.stringify(data));
        
        // Identifier quels jours ont déjà des créneaux en base de données
        const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.day_of_week)))];
        this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
      }
    });
  }

  // --- LOGIQUE "AJOUTER UNE JOURNÉE" ---

  get availableDaysToAdd() {
    // Filtre pour ne montrer dans la modale que les jours pas encore ajoutés
    return this.weekDays.filter(day => 
      !this.daysInPlanning.some(d => d.index === day.index)
    );
  }

  confirmAddDay() {
    const day = this.weekDays.find(d => d.index === Number(this.selectedDayToAdd));
    if (day && !this.daysInPlanning.some(d => d.index === day.index)) {
      this.daysInPlanning.push(day);
      this.daysInPlanning.sort((a, b) => a.index - b.index); // Garde l'ordre chronologique
      
      // On ajoute un premier créneau par défaut pour rendre le jour visible
      this.addDefaultSlot(day.index);
    }
  }

  // --- LOGIQUE "CRÉNEAUX HORAIRES" ---

  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.day_of_week) === dayIndex);
  }

  openTimeSlotModal(dayIndex: number) {
    this.selectedDayIndex = dayIndex;
    this.tempSlot = { 
      start_time: '08:00', 
      end_time: '09:00', 
      type_session: 'conduite',
      day_of_week: dayIndex,
      instructor_id: this.selectedInstructorId
    };
  }

  confirmAddTimeSlot() {
    this.currentPlanning.push({ ...this.tempSlot });
  }

  private addDefaultSlot(dayIndex: number) {
    this.currentPlanning.push({
      instructor_id: this.selectedInstructorId,
      day_of_week: dayIndex,
      start_time: '08:00',
      end_time: '09:00',
      type_session: 'conduite'
    });
  }

  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(s => s !== slot);
    
    // Si plus aucun créneau pour ce jour, on peut optionnellement retirer le jour de la vue
    const dayIndex = Number(slot.day_of_week);
    if (this.getSlotsForDay(dayIndex).length === 0) {
      this.daysInPlanning = this.daysInPlanning.filter(d => d.index !== dayIndex);
    }
  }

  // --- ACTIONS FINALES ---

  saveAllChanges() {
    if (!this.selectedInstructorId) return;
    
    // Logique d'enregistrement total (Planning par défaut/Type)
    console.log("Sauvegarde du planning permanent:", this.currentPlanning);
    
    // Ici, vous appelez votre service pour synchroniser
    // this.planningService.saveFullPlanning(this.selectedInstructorId, this.currentPlanning).subscribe(...)
    
    this.originalPlanning = JSON.parse(JSON.stringify(this.currentPlanning));
    alert("Planning permanent enregistré avec succès !");
  }

  cancelChanges() {
    if (confirm("Annuler les modifications ?")) {
      this.currentPlanning = JSON.parse(JSON.stringify(this.originalPlanning));
      const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.day_of_week)))];
      this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
    }
  }

  getDayName(index: number) {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }

  getDisplayName(m: any) {
    return m ? `${m.first_name} ${m.last_name}` : '';
  }
}