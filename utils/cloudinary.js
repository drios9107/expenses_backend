const cloudinary = require('cloudinary').v2

cloudinary.config({
	cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
	api_key: process.env.CLOUDINARY_API_KEY,
	api_secret: process.env.CLOUDINARY_API_SECRET
})

const MAX_SIZE_BYTES = 1024 * 1024 // 1 MB
const FOLDER = 'transactions'

/**
 * Validates and uploads a Base64 image to Cloudinary.
 * Returns an object ready to merge into the MongoDB body.
 *
 * @param {string} imageBase64 - Base64-encoded image to upload.
 * @param {{ folder?: string }} [options={}] - Upload options.
 * @param {string} [options.folder='transactions'] - Cloudinary destination folder.
 * @returns {Promise<{ image: string, imagePublicId: string }>} Uploaded image URL and public ID.
 * @throws {Error} If the Base64 value is invalid or the image exceeds 1 MB.
 */
const uploadImage = async (imageBase64, { folder = FOLDER } = {}) => {
	if (!imageBase64 || typeof imageBase64 !== 'string') {
		throw new Error('Invalid imageBase64')
	}

	const base64Data = imageBase64.split(',')[1] || imageBase64
	const sizeInBytes = Buffer.from(base64Data, 'base64').length

	if (sizeInBytes > MAX_SIZE_BYTES) {
		const err = new Error('The image exceeds 1 MB')
		err.statusCode = 400
		throw err
	}

	const uploadResult = await cloudinary.uploader.upload(imageBase64, {
		folder,
		resource_type: 'image'
	})

	return {
		image: uploadResult.secure_url,
		imagePublicId: uploadResult.public_id
	}
}

/**
 * Deletes a Cloudinary image by public ID.
 * Failures are logged without throwing, so the API response is not interrupted.
 *
 * @param {string} publicId - Cloudinary public ID to delete.
 * @returns {Promise<void>} Resolves after the delete attempt.
 */
const deleteImage = async publicId => {
	if (!publicId) return
	try {
		await cloudinary.uploader.destroy(publicId, { invalidate: true })
	} catch (err) {
		console.error('Error deleting image from Cloudinary:', err)
	}
}

/**
 * Separates imageBase64 from the rest of the request body.
 *
 * @param {Object} body - Request body that may contain imageBase64.
 * @returns {{ imageBase64: string|undefined, data: Object }} The extracted Base64 value and remaining body.
 */
const extractImagePayload = body => {
	const { imageBase64, ...data } = body
	return { imageBase64, data }
}

module.exports = { uploadImage, deleteImage, extractImagePayload }
