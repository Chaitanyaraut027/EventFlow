import { Kafka } from 'kafkajs';
import { env } from '../config/env.js';
import { statsService } from '../modules/booking-stats/stats.service.js';

let consumer = null;

export async function startKafkaConsumer() {
  if (!env.KAFKA_BROKERS || consumer) {
    return;
  }

  const kafka = new Kafka({
    clientId: env.KAFKA_CLIENT_ID,
    brokers: env.KAFKA_BROKERS.split(',').map((b) => b.trim()),
  });

  consumer = kafka.consumer({ groupId: env.KAFKA_GROUP_ID });
  await consumer.connect();
  await consumer.subscribe({
    topics: ['booking.confirmed', 'booking.cancelled', 'booking.expired'],
    fromBeginning: false,
  });

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      if (!message.value) return;
      try {
        const envelope = JSON.parse(message.value.toString());
        await statsService.handleBookingEvent(envelope);
      } catch (err) {
        console.error(`Failed processing Kafka message on ${topic}:`, err.message);
        throw err;
      }
    },
  });
}

export async function stopKafkaConsumer() {
  if (consumer) {
    await consumer.disconnect().catch(() => {});
    consumer = null;
  }
}
