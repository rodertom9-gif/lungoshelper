import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const emptyData = {
  plugins: [],
  mods: [],
  blockedRoles: [],
};

export class Store {
  constructor(filePath) {
    this.filePath = filePath;
    this.queue = Promise.resolve();
  }

  async list(type) {
    const data = await this.read();
    return [...data[type]].sort((a, b) => a.name.localeCompare(b.name, "de"));
  }

  async add(type, item) {
    this.queue = this.queue.catch(() => {}).then(async () => {
      const data = await this.read();
      const list = data[type];
      const now = new Date().toISOString();
      const existingIndex = list.findIndex(
        (entry) => entry.name.toLowerCase() === item.name.toLowerCase(),
      );

      if (existingIndex !== -1) {
        list[existingIndex] = {
          ...list[existingIndex],
          name: item.name,
          link: item.link,
          updatedAt: now,
        };
        await this.write(data);
        return { item: list[existingIndex], created: false };
      }

      const newItem = {
        name: item.name,
        link: item.link,
        createdAt: now,
        updatedAt: now,
      };

      list.push(newItem);
      await this.write(data);
      return { item: newItem, created: true };
    });

    return this.queue;
  }

  async getBlockedRoles() {
    const data = await this.read();
    return data.blockedRoles;
  }

  async addBlockedRole(roleId) {
    this.queue = this.queue.catch(() => {}).then(async () => {
      const data = await this.read();
      if (!data.blockedRoles.includes(roleId)) {
        data.blockedRoles.push(roleId);
        await this.write(data);
      }
    });
    return this.queue;
  }

  async removeBlockedRole(roleId) {
    this.queue = this.queue.catch(() => {}).then(async () => {
      const data = await this.read();
      data.blockedRoles = data.blockedRoles.filter(id => id !== roleId);
      await this.write(data);
    });
    return this.queue;
  }

  async read() {
    let parsed;

    try {
      parsed = JSON.parse(await readFile(this.filePath, "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }

      parsed = emptyData;
      await this.write(parsed);
    }

    return normalizeData(parsed);
  }

  async write(data) {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, `${JSON.stringify(normalizeData(data), null, 2)}\n`, "utf8");
  }
}

function normalizeData(data) {
  return {
    plugins: Array.isArray(data?.plugins) ? data.plugins.map(normalizeItem) : [],
    mods: Array.isArray(data?.mods) ? data.mods.map(normalizeItem) : [],
    blockedRoles: Array.isArray(data?.blockedRoles) ? data.blockedRoles.map(String) : [],
  };
}

function normalizeItem(item) {
  return {
    name: String(item?.name || "").trim(),
    link: String(item?.link || "").trim(),
    createdAt: item?.createdAt || new Date().toISOString(),
    updatedAt: item?.updatedAt || item?.createdAt || new Date().toISOString(),
  };
}
