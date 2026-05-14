import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

// Import des services
import { InstructorService } from '../../services/instructor.service';
import { PlanningService } from '../../services/planning.service';

interface Slot {
  start_time: string;
  end_time: string;
  lesson_type?: string;
}

@Component({
  selector: 'app-planning-moniteur',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './planning-moniteur.component.html',
  styleUrl: './planning-moniteur.component.scss'
})
export class PlanningMoniteurComponent implements OnInit {

  instructor: any = null;
  instructorId: number | null = null;

  // Structure initiale du planning hebdomadaire
  weeklySchedule: { day: string; short: string; slots: Slot[] }[] = [
    { day: 'Dimanche', short: 'D', slots: [] },
    { day: 'Lundi', short: 'L', slots: [] },
    { day: 'Mardi', short: 'M', slots: [] },
    { day: 'Mercredi', short: 'M', slots: [] },
    { day: 'Jeudi', short: 'J', slots: [] },
    { day: 'Vendredi', short: 'V', slots: [] },
    { day: 'Samedi', short: 'S', slots: [] }
  ];

  selectedDayIndex: number = 0;
  
  // Modèle pour le formulaire d'ajout de créneau (Modal)
  newSlot: Slot = { 
    start_time: '', 
    end_time: '', 
    lesson_type: 'Conduite' 
  };

  constructor(
    private route: ActivatedRoute,
    private instructorService: InstructorService,
    private planningService: PlanningService
  ) {}

  ngOnInit(): void {
    // 1. Extraction de l'ID du moniteur depuis la route
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.instructorId = Number(idParam);
      this.loadInstructorData(this.instructorId);
    }
  }

  /**
   * Charge les informations du moniteur pour l'affichage dynamique
   */
  loadInstructorData(id: number): void {
    this.instructorService.getById(id).subscribe({
      next: (data) => {
        this.instructor = data;
      },
      error: (err) => {
        console.error("Erreur lors du chargement des données du moniteur", err);
      }
    });
  }

  // ================= GESTION DE L'INTERFACE (UI) =================

  /**
   * Prépare l'ouverture du modal pour un jour précis
   */
  prepareAddTimeSlot(index: number): void {
    this.selectedDayIndex = index;
    // Réinitialisation des champs du modal
    this.newSlot = { start_time: '', end_time: '', lesson_type: 'Conduite' };
  }

  /**
   * Ajoute le créneau saisi dans le tableau local (avant sauvegarde)
   */
  addTimeSlot(): void {
    if (this.newSlot.start_time && this.newSlot.end_time) {
      // Ajout dans le jour sélectionné
      this.weeklySchedule[this.selectedDayIndex].slots.push({ ...this.newSlot });
      
      // Tri automatique des créneaux par heure de début
      this.weeklySchedule[this.selectedDayIndex].slots.sort((a, b) => 
        a.start_time.localeCompare(b.start_time)
      );
    }
  }

  /**
   * Supprime un créneau de la liste locale
   */
  removeSlot(dayIndex: number, slotIndex: number): void {
    this.weeklySchedule[dayIndex].slots.splice(slotIndex, 1);
  }

}