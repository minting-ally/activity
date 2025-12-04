package com.example.service;

import com.example.entity.User;

import com.baomidou.mybatisplus.extension.service.IService;

/**
 * <p>
 *  服务类
 * </p>
 *
 * @author hhhiwnny
 * @since 2023-03-19
 */
public interface IUserService extends IService<User> {

    User login(User user);

}
