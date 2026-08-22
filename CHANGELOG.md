# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [2.4.0] - 2026-08-22

### Added

- **pi agent adapter** (`pi_plugin/`): tools wrapped as pi `AgentTool` definitions（TypeBox schema），`package.json` exports `./pi`，`tsconfig.pi.json` 隔离类型检查。依赖 `@earendil-works/pi-agent-core >= 0.84.2`（peer），`@sinclair/typebox`。

