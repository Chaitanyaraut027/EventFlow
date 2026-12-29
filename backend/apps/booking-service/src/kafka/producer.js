import { Kafka } from 'kafkajs';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let producer = null;
let connected = false;

export async function getKafkaProducer() {
  if (!env.KAFKA_BROKERS) {
    return null;
  }

  if (!producer) {
    const kafka = new Kafka({
      clientId: env.KAFKA_CLIENT_ID,
      brokers: env.KAFKA_BROKERS.split(',').map((b) => b.trim()),
    });
    producer = kafka.producer();
  }

  if (!connected) {
    await producer.connect();
    connected = true;
    logger.info('Kafka producer connected', { brokers: env.KAFKA_BROKERS });
  }

  return producer;
}

export async function publishKafkaMessage({ topic, key, value }) {
  const p = await getKafkaProducer();
  if (!p) {
    throw new Error('KAFKA_BROKERS is not configured');
  }

  await p.send({
    topic,
    messages: [
      {
        key: String(key),
        value: JSON.stringify(value),
      },
    ],
  });
}

export async function disconnectProducer() {
  if (producer && connected) {
    await producer.disconnect().catch(() => {});
    connected = false;
  }
}
