import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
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
    private route: ActivatedRoute,
    private instructorService: InstructorService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.loadInstructorData(id);
    }
  }

  // ================= LOAD =================

  loadInstructorData(id: number) {
    this.instructorService.getById(id).subscribe((res: any) => {
      this.instructor = res;
      this.loadSchedule(id);
    });
  }

  loadSchedule(instructorId: number) {
    const url = `https://www.infinity-prod.com/beta/formula1/admin-api/records/instructor_schedule?filter=instructor_id,eq,${instructorId}`;

    this.http.get<any>(url).subscribe(res => {
      const records = res.records || [];

      // clear existing
      this.weeklySchedule.forEach(d => d.slots = []);

      records.forEach((record: any) => {
        const index = record.schedule_day;

        if (index >= 0 && index <= 6) {
          this.weeklySchedule[index].slots.push({
            start_time: record.start_time.slice(0,5),
            end_time: record.end_time.slice(0,5)
          });
        }
      });
    });
  }

  // ================= UI =================

  prepareAddTimeSlot(index: number) {
    this.selectedDayIndex = index;
    this.newSlot = { start_time: '', end_time: '', lesson_type: 'Conduite' };
  }

  addTimeSlot() {
    this.weeklySchedule[this.selectedDayIndex].slots.push({ ...this.newSlot });
  }

  removeSlot(dayIndex: number, slotIndex: number) {
    this.weeklySchedule[dayIndex].slots.splice(slotIndex, 1);
  }

  // ================= SAVE =================

  saveAll() {
    const instructorId = this.instructor.id;

    const requests: any[] = [];

    this.weeklySchedule.forEach((day, index) => {
      day.slots.forEach((slot: Slot) => {

        const payload = {
          instructor_id: instructorId,
          schedule_day: index, // 🔥 correct mapping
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
      console.log("Nothing to save");
      return;
    }

    forkJoin(requests).subscribe({
      next: () => {
        console.log("Schedule saved successfully");
        this.loadSchedule(instructorId); // 🔥 reload after save
      },
      error: (err) => {
        console.error("Save error:", err);
      }
    });
  }
}