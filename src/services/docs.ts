import { supabase } from '../lib/supabase'

export type DocType = 'runbook' | 'sop' | 'template' | 'general'

export interface Document {
  id: string
  organization_id: string
  title: string
  description: string | null
  content: string | null
  doc_type: DocType
  category: string | null
  version: string | null
  author_id: string | null
  is_published: boolean
  created_at: string
  updated_at: string
  author?: { id: string; full_name: string; avatar_url: string | null } | null
}

const SELECT = '*, author:profiles!author_id(id, full_name, avatar_url)'

export const docsService = {
  async list(orgId: string, docType?: DocType) {
    let q = supabase
      .from('documents' as any)
      .select(SELECT)
      .eq('organization_id', orgId)
      .order('updated_at', { ascending: false })
    if (docType) q = q.eq('doc_type', docType)
    const { data, error } = await q
    if (error) throw error
    return data as unknown as Document[]
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('documents' as any)
      .select(SELECT)
      .eq('id', id)
      .single()
    if (error) throw error
    return data as unknown as Document
  },

  async create(doc: {
    organization_id: string
    title: string
    description?: string
    content?: string
    doc_type: DocType
    category?: string
    author_id: string
  }) {
    const { data, error } = await supabase
      .from('documents' as any)
      .insert(doc as any)
      .select(SELECT)
      .single()
    if (error) throw error
    return data as unknown as Document
  },

  async update(id: string, patch: Partial<Pick<Document, 'title' | 'description' | 'content' | 'doc_type' | 'category' | 'version' | 'is_published'>>) {
    const { data, error } = await supabase
      .from('documents' as any)
      .update({ ...patch, updated_at: new Date().toISOString() } as any)
      .eq('id', id)
      .select(SELECT)
      .single()
    if (error) throw error
    return data as unknown as Document
  },

  async remove(id: string) {
    const { error } = await supabase
      .from('documents' as any)
      .delete()
      .eq('id', id)
    if (error) throw error
  },
}
