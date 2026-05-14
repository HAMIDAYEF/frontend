import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

// Services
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

  // Structure du planning (0 = Dimanche, 1 = Lundi, etc.)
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
  
  // Modèle pour le formulaire d'ajout
  newSlot: Slot = { 
    start_time: '', 
    end_time: '', 
    lesson_type: 'Conduite' 
  };

  constructor(
    private route: ActivatedRoute,
    private instructorService: InstructorService,
    private planningService: PlanningService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // 1. Récupérer l'ID depuis l'URL (/planning-moniteur/:id)
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.instructorId = Number(idParam);
      this.loadInstructorData(this.instructorId);
    }
  }

  /**
   * Charge le nom et prénom du moniteur
   */
  loadInstructorData(id: number): void {
    this.instructorService.getById(id).subscribe({
      next: (data) => {
        this.instructor = data;
      },
      error: (err) => console.error("Erreur chargement moniteur", err)
    });
  }

  // ================= ACTIONS INTERFACE =================

  /**
   * Prépare l'ajout d'un créneau pour un jour spécifique
   */
  prepareAddTimeSlot(index: number): void {
    this.selectedDayIndex = index;
    // Reset du formulaire
    this.newSlot = { start_time: '', end_time: '', lesson_type: 'Conduite' };
  }

  /**
   * Ajoute le créneau au tableau local (avant sauvegarde)
   */
  addTimeSlot(): void {
    if (this.newSlot.start_time && this.newSlot.end_time) {
      // On ajoute une copie du slot au jour sélectionné
      this.weeklySchedule[this.selectedDayIndex].slots.push({ ...this.newSlot });
      
      // Optionnel: trier par heure de début
      this.weeklySchedule[this.selectedDayIndex].slots.sort((a, b) => 
        a.start_time.localeCompare(b.start_time)
      );
    }
  }

  /**
   * Supprime un créneau du tableau local
   */
  removeSlot(dayIndex: number, slotIndex: number): void {
    this.weeklySchedule[dayIndex].slots.splice(slotIndex, 1);
  }

  // ================= SAUVEGARDE =================

  /**
   * Envoie tout le planning à l'API
   */
  saveAll(): void {
    if (!this.instructorId) {
      alert("Erreur : Aucun moniteur identifié.");
      return;
    }

    const requests: any[] = [];

    // On parcourt chaque jour et chaque créneau
    this.weeklySchedule.forEach((day, index) => {
      day.slots.forEach((slot) => {
        const payload = {
          instructor_id: this.instructorId,
          schedule_day: index, // 0 à 6
          start_time: slot.start_time + ':00', // Format HH:mm:ss
          end_time: slot.end_time + ':00',
          is_available: true
        };

        // On utilise le service pour créer la requête
        requests.push(this.planningService.create(payload));
      });
    });

    if (requests.length === 0) {
      alert("Veuillez ajouter au moins un créneau.");
      return;
    }

    // On exécute toutes les requêtes en parallèle
    forkJoin(requests).subscribe({
      next: () => {
        alert("Planning enregistré avec succès !");
      },
      error: (err) => {
        console.error("Erreur sauvegarde", err);
        alert("Erreur lors de l'enregistrement.");
      }
    });
  }
}