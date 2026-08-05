/**
 * claw-obs Plugin for OpenClaw
 */

import ObservationPlugin from "../openclaw_plugin/index.js";

const plugin = {
  register(api: any): void {
    api.registerPlugin({
      id: "claw-obs",
      name: "Claw Observability Platform",
      version: "2.0.1",
      plugin: new ObservationPlugin(),
    });
  },
  async activate(context: any): Promise<void> {
    const { activate } = await import("../openclaw_plugin/index.js");
    await activate(context);
  },
};

export default plugin;
