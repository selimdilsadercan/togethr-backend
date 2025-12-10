import { api } from "encore.dev/api"
import { supabase } from "../supabase"

export interface UploadCardImageRequest {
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
  async ({ cardId, imageBase64 }: UploadCardImageRequest): Promise<UploadCardImageResponse> => {
    try {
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
