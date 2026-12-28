export const avatarTypes = ['image/jpeg', 'image/png', 'image/webp']

const maxSourceBytes = 15 * 1024 * 1024
const maxSide = 512

export async function prepareAvatar(file: File): Promise<Blob> {
    if (!avatarTypes.includes(file.type)) {
        throw new Error('Choose a JPG, PNG, or WebP image.')
    }
    if (file.size > maxSourceBytes) {
        throw new Error('The image must be 15 MB or smaller.')
    }

    const image = await createImageBitmap(file).catch(() => {
        throw new Error('This image could not be read. Please choose another one.')
    })

    try {
        const cropSide = Math.min(image.width, image.height)
        const side = Math.min(cropSide, maxSide)
        const canvas = document.createElement('canvas')
        canvas.width = side
        canvas.height = side
        canvas.getContext('2d')?.drawImage(
            image,
            (image.width - cropSide) / 2,
            (image.height - cropSide) / 2,
            cropSide,
            cropSide,
            0,
            0,
            side,
            side,
        )

        // Browsers that cannot encode WebP fall back to PNG, which the API also accepts.
        const blob = await new Promise<Blob | null>((resolve) => {
            canvas.toBlob(resolve, 'image/webp', 0.85)
        })
        if (!blob) throw new Error('This image could not be processed. Please choose another one.')

        return blob
    } finally {
        image.close()
    }
}
