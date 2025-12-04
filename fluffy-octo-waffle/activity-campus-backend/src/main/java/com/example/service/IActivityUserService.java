package com.example.service;

import com.example.entity.ActivityUser;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 *  服务类
 * </p>
 *
 * @author 
 * @since 2025-11-27
 */
public interface IActivityUserService extends IService<ActivityUser> {

    List<ActivityUser> getMyAuditList(Integer userId, String auditState);
}
