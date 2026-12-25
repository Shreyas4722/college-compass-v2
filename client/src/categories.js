import { Building2, DoorOpen, Dumbbell, GraduationCap, House, Utensils } from 'lucide-react'

export const CATEGORIES = {
  academic: { label: 'Academic', color: '#7b0c0c', icon: GraduationCap },
  facility: { label: 'Facilities', color: '#24557f', icon: Building2 },
  dining: { label: 'Food', color: '#23683f', icon: Utensils },
  residence: { label: 'Hostels', color: '#634392', icon: House },
  sports: { label: 'Sports', color: '#9a4a00', icon: Dumbbell },
  entrance: { label: 'Gates', color: '#26252b', icon: DoorOpen },
}
