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
  // Liste des moniteurs pour le sélecteur
  allInstructors: any[] = [];
  selectedInstructorId: number | null = null;
  selectedInstructorName: string = '';

  // État du planning
  currentPlanning: any[] = []; // Créneaux affichés et modifiables
  originalPlanning: any[] = []; // Sauvegarde pour "Annuler les changements"
  daysInPlanning: any[] = []; // Liste des jours actuellement "activés" (visibles)

  // Modèles pour les formulaires des modales
  selectedDayToAdd: number = 2; // Par défaut Lundi (2)
  selectedDayIndex: number = 1;
  tempSlot: any = { start_time: '08:00', end_time: '09:00', type_session: 'conduite' };

  // Structure de référence (Index 1=Dimanche à 7=Samedi)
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
      },
      error: (err) => console.error('Erreur chargement moniteurs', err)
    });
  }

  /**
   * Se déclenche quand on choisit un moniteur. Charge son planning permanent.
   */
  onInstructorChange() {
    if (!this.selectedInstructorId) return;

    const instructor = this.allInstructors.find(m => m.id === this.selectedInstructorId);
    this.selectedInstructorName = instructor ? `${instructor.first_name} ${instructor.last_name}` : '';

    this.planningService.getByInstructor(this.selectedInstructorId).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res.records || []);
        // Clonage pour pouvoir annuler les modifs plus tard
        this.currentPlanning = JSON.parse(JSON.stringify(data));
        this.originalPlanning = JSON.parse(JSON.stringify(data));
        
        // On détermine quels jours ont déjà des données pour les afficher
        this.updateVisibleDays();
      },
      error: (err) => console.error('Erreur chargement planning', err)
    });
  }

  private updateVisibleDays() {
    const activeIndexes = [...new Set(this.currentPlanning.map(p => Number(p.day_of_week)))];
    this.daysInPlanning = this.weekDays.filter(d => activeIndexes.includes(d.index));
  }

  /**
   * Retourne les jours qui n'ont pas encore été ajoutés au planning
   */
  get availableDaysToAdd() {
    return this.weekDays.filter(day => 
      !this.daysInPlanning.some(d => d.index === day.index)
    );
  }

  /**
   * Action de la modale "Ajouter une journée"
   */
  confirmAddDay() {
    const dayIndex = Number(this.selectedDayToAdd);
    const dayObj = this.weekDays.find(d => d.index === dayIndex);
    
    if (dayObj && !this.daysInPlanning.some(d => d.index === dayIndex)) {
      this.daysInPlanning.push(dayObj);
      this.daysInPlanning.sort((a, b) => a.index - b.index);
      
      // On ajoute un premier créneau vide par défaut pour que la ligne ne soit pas vide
      this.addDefaultSlot(dayIndex);
    }
  }

  /**
   * Filtre les créneaux de la liste globale pour un jour précis
   */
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
    // Si la journée n'a plus aucun créneau, on la retire de la vue
    this.updateVisibleDays();
  }

  /**
   * Enregistre le planning permanent (Planning Type)
   */
  saveAllChanges() {
    if (!this.selectedInstructorId) return;

    // Le payload contient tous les créneaux pour les jours 1 à 7
    this.planningService.updateInstructorPlanning(this.selectedInstructorId, this.currentPlanning).subscribe({
      next: () => {
        alert("Planning permanent enregistré !");
        this.originalPlanning = JSON.parse(JSON.stringify(this.currentPlanning));
      },
      error: (err) => alert("Erreur lors de la sauvegarde")
    });
  }

  cancelChanges() {
    this.currentPlanning = JSON.parse(JSON.stringify(this.originalPlanning));
    this.updateVisibleDays();
  }

  getDayName(index: number): string {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }
}