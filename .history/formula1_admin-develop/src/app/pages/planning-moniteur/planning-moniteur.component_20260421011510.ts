import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router'; // Import pour récupérer l'ID
import { InstructorService } from '../../services/instructor.service';
import { HttpClient } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

interface Slot {
  start_time: string;
  end_time: string;
  lesson_type?: string;
}

@Component({
  selector: 'app-planning-moniteur',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule],
  templateUrl: './planning-moniteur.component.html',
  styleUrl: './planning-moniteur.component.scss'
})
export class PlanningMoniteurComponent implements OnInit {

  instructor: any = null;
  instructorId: number | null = null;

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
  newSlot: Slot = { start_time: '', end_time: '', lesson_type: 'Conduite' };

  constructor(
    private route: ActivatedRoute, // Injecter ActivatedRoute
    private instructorService: InstructorService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    // Récupérer l'ID passé dans l'URL (ex: /planning-moniteur/17)
    const idParam = this.route.snapshot.paramMap.get('id');
    
    if (idParam) {
      this.instructorId = Number(idParam);
      this.loadInstructor(this.instructorId);
    }
  }

  // Charger les détails du moniteur pour afficher son nom
  loadInstructor(id: number): void {
    this.instructorService.getById(id).subscribe({
      next: (data) => {
        this.instructor = data;
        console.log("Moniteur chargé :", this.instructor);
      },
      error: (err) => {
        console.error("Erreur lors du chargement du moniteur", err);
      }
    });
  }

  // ================= UI =================

  prepareAddTimeSlot(index: number) {
    this.selectedDayIndex = index;
    this.newSlot = { start_time: '', end_time: '', lesson_type: 'Conduite' };
  }

  addTimeSlot() {
    // Ajouter le créneau au tableau local
    if (this.newSlot.start_time && this.newSlot.end_time) {
      this.weeklySchedule[this.selectedDayIndex].slots.push({ ...this.newSlot });
    }
  }

  removeSlot(dayIndex: number, slotIndex: number) {
    this.weeklySchedule[dayIndex].slots.splice(slotIndex, 1);
  }

  // ================= SAVE =================

  saveAll() {
    if (!this.instructor || !this.instructor.id) {
      alert("Erreur : Aucun moniteur identifié.");
      return;
    }

    const instructorId = this.instructor.id;
    const requests: any[] = [];

    this.weeklySchedule.forEach((day, index) => {
      day.slots.forEach((slot: Slot) => {
        const payload = {
          instructor_id: instructorId,
          schedule_day: index, 
          start_time: slot.start_time + ':00',
          end_time: slot.end_time + ':00',
          is_available: true
        };

        requests.push(
          this.http.post(
            'https://www.infinity-prod.com/beta/formula1/admin-api/records/instructor_schedule',
            payload,
            { withCredentials: true }
          )
        );
      });
    });

    if (requests.length === 0) {
      alert("Aucun créneau à enregistrer.");
      return;
    }

    forkJoin(requests).subscribe({
      next: () => {
        alert("Planning enregistré avec succès !");
      },
      error: (err) => {
        console.error("Erreur lors de la sauvegarde :", err);
        alert("Une erreur est survenue lors de l'enregistrement.");
      }
    });
  }
}