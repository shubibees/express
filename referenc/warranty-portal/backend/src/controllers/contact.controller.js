import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const createMessage = async (req, res) => {
    try {
        const { name, email, mobileNumber, subject, message } = req.body;
        const contactMessage = await prisma.contactMessage.create({
            data: {
                name,
                email,
                mobileNumber,
                subject,
                message
            }
        });
        res.status(201).json({ success: true, data: contactMessage });
    } catch (error) {
        console.error('Create contact message error:', error);
        res.status(500).json({ success: false, message: 'Failed to submit message' });
    }
};

export const getAllMessages = async (req, res) => {
    try {
        const messages = await prisma.contactMessage.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json({ success: true, data: messages });
    } catch (error) {
        console.error('Get contact messages error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch messages' });
    }
};
