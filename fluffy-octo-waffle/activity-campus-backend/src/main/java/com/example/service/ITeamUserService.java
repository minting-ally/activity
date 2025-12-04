package com.example.service;

import com.example.entity.TeamUser;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 *  服务类
 * </p>
 *
 * @author 
 * @since 2025-11-24
 */
public interface ITeamUserService extends IService<TeamUser> {

    List<TeamUser> getMyAuditList(Integer userId, String auditState);
}
