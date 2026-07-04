import { prisma } from './prisma.js'

export async function createNotification(
  userId: string,
  title: string,
  description: string,
  actionLink?: string
) {
  try {
    return await prisma.notification.create({
      data: {
        userId,
        title,
        description,
        actionLink,
      },
    })
  } catch (error) {
    console.error('Failed to create notification:', error)
  }
}

/**
 * Notifies the first user in the waiting queue for a given listing that it is now available
 */
export async function notifyWaitlistUser(listingId: string) {
  try {
    const nextInQueue = await prisma.waitingQueue.findFirst({
      where: { listingId },
      orderBy: { position: 'asc' },
      include: {
        listing: { select: { title: true } },
      },
    })

    if (!nextInQueue) return

    // Notify them
    await createNotification(
      nextInQueue.userId,
      'Hardware Item Available!',
      `The hardware item "${nextInQueue.listing.title}" you are waiting for is now back in stock. Request it now!`,
      `/listings/${listingId}`
    )

    // Update their waitlist entry with notifiedAt and a 24h expiration
    await prisma.waitingQueue.update({
      where: { id: nextInQueue.id },
      data: {
        notifiedAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    })
  } catch (error) {
    console.error('Failed to notify waitlist user:', error)
  }
}
