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

  // Gestion du planning (State management)
  // originalPlanning sert de sauvegarde pour la fonction "Annuler"
  originalPlanning: any[] = [];
  currentPlanning: any[] = [];

  // Structure des jours (1 = Dimanche selon votre DB)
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

  /**
   * Charge la liste des moniteurs pour le sélecteur
   */
  loadInstructors() {
    this.instructorService.getAll().subscribe({
      next: (res: any) => {
        this.allInstructors = Array.isArray(res) ? res : (res.records || []);
      },
      error: (err) => console.error('Erreur chargement moniteurs', err)
    });
  }

  /**
   * Appelé lors du changement de moniteur. Charge ses disponibilités (schedules).
   */
  onInstructorChange() {
    if (!this.selectedInstructorId) return;

    const instructor = this.allInstructors.find(m => m.id === this.selectedInstructorId);
    this.selectedInstructorName = instructor ? `${instructor.first_name} ${instructor.last_name}` : '';

    this.planningService.getByInstructor(this.selectedInstructorId).subscribe({
      next: (res: any) => {
        const data = Array.isArray(res) ? res : (res.records || []);
        // On crée une copie profonde pour pouvoir annuler les changements plus tard
        this.originalPlanning = JSON.parse(JSON.stringify(data));
        this.currentPlanning = JSON.parse(JSON.stringify(data));
      },
      error: (err) => console.error('Erreur chargement planning', err)
    });
  }

  /**
   * Filtre les créneaux pour un jour spécifique (1 à 7)
   */
  getSlotsForDay(dayIndex: number) {
    return this.currentPlanning.filter(p => Number(p.day_of_week) === dayIndex);
  }

  /**
   * Ajoute un nouveau créneau vide pour un jour donné (Interface seulement)
   */
  addTimeSlot(dayIndex: number) {
    if (!this.selectedInstructorId) return;

    const newSlot = {
      instructor_id: this.selectedInstructorId,
      day_of_week: dayIndex,
      start_time: '08:00',
      end_time: '09:00',
      type_session: 'conduite'
    };

    this.currentPlanning.push(newSlot);
  }

  /**
   * Supprime un créneau localement (Interface seulement)
   */
  removeSlot(slot: any) {
    this.currentPlanning = this.currentPlanning.filter(p => p !== slot);
  }

  /**
   * Annule tous les changements en cours en restaurant la copie originale
   */
  cancelChanges() {
    if (confirm("Voulez-vous vraiment annuler toutes vos modifications non enregistrées ?")) {
      this.currentPlanning = JSON.parse(JSON.stringify(this.originalPlanning));
    }
  }

  /**
   * Enregistre tout le planning (Ajouts, Modifications et Suppressions)
   */
  saveAllChanges() {
    if (!this.selectedInstructorId) return;

    // Logique simplifiée : Dans une vraie app, on comparerait les deux tableaux
    // Ici, on peut par exemple vider le planning existant du moniteur et tout ré-insérer,
    // ou traiter les cas individuellement selon votre API.
    
    // Exemple d'envoi global (si votre API supporte l'envoi d'un tableau complet) :
    // this.planningService.syncInstructorPlanning(this.selectedInstructorId, this.currentPlanning).subscribe(...)

    console.log("Données à envoyer au backend :", this.currentPlanning);
    
    // Si vous devez traiter un par un :
    this.currentPlanning.forEach(slot => {
      if (!slot.id) {
        this.planningService.create(slot).subscribe();
      } else {
        this.planningService.update(slot.id, slot).subscribe();
      }
    });

    // On remet à jour la sauvegarde après succès
    this.originalPlanning = JSON.parse(JSON.stringify(this.currentPlanning));
    alert("Planning mis à jour avec succès !");
  }

  /**
   * Aide à l'affichage : retourne le label complet du jour
   */
  getDayName(index: number): string {
    return this.weekDays.find(d => d.index === index)?.fullName || '';
  }
}