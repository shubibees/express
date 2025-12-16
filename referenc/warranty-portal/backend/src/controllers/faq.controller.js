import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

export const createFAQ = async (req, res) => {
    try {
        const { question, answer, status } = req.body;
        const faq = await prisma.fAQ.create({
            data: {
                question,
                answer,
                status: status || 'ACTIVE'
            }
        });
        res.status(201).json({ success: true, data: faq });
    } catch (error) {
        console.error('Create FAQ error:', error);
        res.status(500).json({ success: false, message: 'Failed to create FAQ' });
    }
};

export const getAllFAQs = async (req, res) => {
    try {
        const faqs = await prisma.fAQ.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.json({ success: true, data: faqs });
    } catch (error) {
        console.error('Get FAQs error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch FAQs' });
    }
};

export const updateFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        const { question, answer, status } = req.body;
        const faq = await prisma.fAQ.update({
            where: { id },
            data: { question, answer, status }
        });
        res.json({ success: true, data: faq });
    } catch (error) {
        console.error('Update FAQ error:', error);
        res.status(500).json({ success: false, message: 'Failed to update FAQ' });
    }
};

export const deleteFAQ = async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.fAQ.delete({
            where: { id }
        });
        res.json({ success: true, message: 'FAQ deleted successfully' });
    } catch (error) {
        console.error('Delete FAQ error:', error);
        res.status(500).json({ success: false, message: 'Failed to delete FAQ' });
    }
};
