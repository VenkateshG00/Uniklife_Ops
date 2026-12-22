import { supabase } from '../lib/supabase'

export const coursesService = {
  async list(orgId: string) {
    const { data, error } = await supabase
      .from('courses' as any)
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data as any[]
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('courses' as any)
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data as any
  },

  async create(course: { organization_id: string; title: string; description?: string; category?: string; duration_hours?: number; is_mandatory?: boolean; created_by: string }) {
    const { data, error } = await supabase
      .from('courses' as any)
      .insert(course as any)
      .select()
      .single()
    if (error) throw error
    return data as any
  },

  async update(id: string, patch: Record<string, unknown>) {
    const { data, error } = await supabase
      .from('courses' as any)
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as any
  },

  async remove(id: string) {
    const { error } = await supabase
      .from('courses' as any)
      .delete()
      .eq('id', id)
    if (error) throw error
  },
}

export const enrollmentsService = {
  async listMine(userId: string) {
    const { data, error } = await supabase
      .from('course_enrollments' as any)
      .select('*, courses(*)')
      .eq('user_id', userId)
      .order('enrolled_at', { ascending: false })
    if (error) throw error
    return data as any[]
  },

  async enroll(params: { course_id: string; user_id: string; organization_id: string }) {
    const { data, error } = await supabase
      .from('course_enrollments' as any)
      .insert({ ...params, status: 'enrolled', progress_pct: 0 } as any)
      .select()
      .single()
    if (error) throw error
    return data as any
  },

  async updateProgress(id: string, progressPct: number) {
    const patch: Record<string, unknown> = { progress_pct: progressPct }
    if (progressPct >= 100) {
      patch.status = 'completed'
      patch.completed_at = new Date().toISOString()
    } else if (progressPct > 0) {
      patch.status = 'in_progress'
    }
    const { data, error } = await supabase
      .from('course_enrollments' as any)
      .update(patch as any)
      .eq('id', id)
      .select()
      .single()
    if (error) throw error
    return data as any
  },

  async drop(id: string) {
    const { error } = await supabase
      .from('course_enrollments' as any)
      .update({ status: 'dropped' } as any)
      .eq('id', id)
    if (error) throw error
  },
}

export const certificationsService = {
  async listMine(userId: string) {
    const { data, error } = await supabase
      .from('certifications' as any)
      .select('*, courses(title)')
      .eq('user_id', userId)
      .order('issued_at', { ascending: false })
    if (error) throw error
    return data as any[]
  },

  async listAll(orgId: string) {
    const { data, error } = await supabase
      .from('certifications' as any)
      .select('*, courses(title), profiles!user_id(full_name)')
      .eq('organization_id', orgId)
      .order('issued_at', { ascending: false })
    if (error) throw error
    return data as any[]
  },

  async create(cert: { organization_id: string; user_id: string; title: string; expires_at?: string; course_id?: string }) {
    const { data, error } = await supabase
      .from('certifications' as any)
      .insert({ ...cert, status: 'active' } as any)
      .select()
      .single()
    if (error) throw error
    return data as any
  },

  async revoke(id: string) {
    const { error } = await supabase
      .from('certifications' as any)
      .update({ status: 'revoked' } as any)
      .eq('id', id)
    if (error) throw error
  },
}
