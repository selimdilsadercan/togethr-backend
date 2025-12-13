import { api } from "encore.dev/api"
import { supabase } from "../supabase"

// =====================================================
// HELPER FUNCTIONS
// =====================================================

async function validateUser(clerkId: string): Promise<{ success: boolean; userId?: string; error?: string }> {
    const { data, error } = await supabase.rpc('get_user_by_clerk_id', {
        p_clerk_id: clerkId
    })
    if (error || !data || data.length === 0) {
        return { success: false, error: 'User not found' }
    }
    return { success: true, userId: data[0].user_id }
}

export interface UploadCardImageRequest {
  clerkId: string
  cardId: string
  imageBase64: string // Base64 encoded image data
}

export interface UploadCardImageResponse {
  success: boolean
  imageUrl?: string
  error?: string
}

export const uploadCardImage = api(
  { method: "POST", path: "/upload-card-image", expose: true },
  async ({ clerkId, cardId, imageBase64 }: UploadCardImageRequest): Promise<UploadCardImageResponse> => {
    try {
      // Validate user
      const userValidation = await validateUser(clerkId)
      if (!userValidation.success) {
        return { success: false, error: userValidation.error }
      }

      const fileName = `card-${cardId}-${Date.now()}.jpg`
      const filePath = `card-images/${fileName}`

      // Convert base64 to buffer
      const buffer = Buffer.from(imageBase64, 'base64')

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('card-images')
        .upload(filePath, buffer, {
          contentType: 'image/jpeg',
          upsert: true
        })

      if (uploadError) {
        return { success: false, error: uploadError.message }
      }

      const { data: publicUrlData } = supabase.storage
        .from('card-images')
        .getPublicUrl(filePath)

      return {
        success: true,
        imageUrl: publicUrlData.publicUrl
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }
    }
  }
)
