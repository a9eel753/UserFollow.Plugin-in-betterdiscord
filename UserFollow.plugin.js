/**
 * @name FollowUser
 * @description Follow a user into voice channels via right click menu
 * @version 1.0.0
 * @author 9at
 * @authorId 815634782419025920
 * @source 
https://github.com/a9eel753/UserFollow.Plugin-in-betterdiscord
 * @changelogDate 2026-12-01
 *
 */

const { ContextMenu, Webpack } = BdApi;

module.exports = class FollowUserBD {
    start() {
        this.followUserId = null;

        try {
            this.SelectedChannelStore = Webpack.getModule(m => m?.getVoiceChannelId);
            this.ChannelActions = Webpack.getModule(m => m?.selectVoiceChannel);
            this.FluxDispatcher = Webpack.getModule(m => m?.subscribe && m?.dispatch);

            if (!this.FluxDispatcher || !this.ChannelActions || !this.SelectedChannelStore) {
                throw new Error("Modules not found");
            }

            this.voiceHandler = (e) => {
                if (!this.followUserId) return;
                if (!e?.voiceStates) return;

                for (const state of e.voiceStates) {
                    if (state.userId !== this.followUserId) continue;
                    if (!state.channelId) continue;

                    const myChannel = this.SelectedChannelStore.getVoiceChannelId();
                    if (myChannel !== state.channelId) {
                        this.ChannelActions.selectVoiceChannel(state.channelId);
                    }
                }
            };

            this.FluxDispatcher.subscribe("VOICE_STATE_UPDATES", this.voiceHandler);

            this.contextPatches = [];
            this.patchContextMenus();

            console.log("[FollowUserBD] Started");

        } catch (err) {
            console.error("[FollowUserBD] Start failed:", err);
            throw err;
        }
    }

    stop() {
        try {
            if (this.FluxDispatcher && this.voiceHandler) {
                this.FluxDispatcher.unsubscribe("VOICE_STATE_UPDATES", this.voiceHandler);
            }
            if (this.contextPatches) this.contextPatches.forEach(c => c());
        } catch (e) {}

        console.log("[FollowUserBD] Stopped");
    }

    patchContextMenus() {
        const patchFunction = (retVal, props) => {
            if (!props?.user) return;

            const isFollowed = this.followUserId === props.user.id;

            const item = ContextMenu.buildItem({
                type: "toggle",
                label: "Follow User",
                active: isFollowed,
                action: () => {
                    this.followUserId = isFollowed ? null : props.user.id;
                }
            });

            retVal.props?.children?.splice(1, 0, item);
        };

        this.contextPatches.push(ContextMenu.patch("user-context", patchFunction));
    }
};
